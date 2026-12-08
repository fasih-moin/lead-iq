import json
import logging
import os
import re
import threading
import time
import google.generativeai as genai
from dotenv import load_dotenv
from prompts import SYSTEM_PROMPT, QUALIFICATION_PROMPT_TEMPLATE

load_dotenv()
logger = logging.getLogger(__name__)

# Free tier ≈ 15 RPM — stay under with 5s spacing + serialized queue
MIN_REQUEST_INTERVAL = float(os.getenv("GEMINI_MIN_INTERVAL_SEC", "5"))
MAX_RETRIES = int(os.getenv("GEMINI_MAX_RETRIES", "4"))
RETRY_BACKOFF_SEC = [15, 30, 60, 90]
# Seconds one Gemini request may take before it's abandoned.
REQUEST_TIMEOUT_SEC = float(os.getenv("GEMINI_REQUEST_TIMEOUT_SEC", "60"))
# Upper bound on one qualification, retries and backoff included. A Vercel
# function is stopped at 300s (Hobby), so stop early there and leave the lead
# "pending" for Re-Qualify instead of being cut off mid-request.
_default_budget = "240" if os.getenv("VERCEL") else "0"
TIME_BUDGET_SEC = float(os.getenv("GEMINI_TIME_BUDGET_SEC", _default_budget))  # 0 = no limit

_rate_lock = threading.Lock()
_last_request_at = 0.0

SIZE_SCORES = {
    "1000+": 95,
    "501-1000": 80,
    "201-500": 62,
    "51-200": 42,
    "11-50": 22,
    "1-10": 8,
}

BUDGET_SCORES = {
    "$500K+": 95,
    "$100K-$500K": 78,
    "$25K-$100K": 55,
    "$5K-$25K": 30,
    "<$5K": 8,
}

ENGAGEMENT_SCORES = {"high": 90, "medium": 55, "low": 15}

SOURCE_SCORES = {
    "referral": 95,
    "inbound_call": 80,
    "trade_show": 65,
    "website": 52,
    "email_campaign": 40,
    "social_media": 28,
    "cold_outreach": 15,
    "other": 25,
}

INDUSTRY_SCORES = {
    "SaaS": 90,
    "FinTech": 88,
    "Healthcare": 72,
    "Consulting": 70,
    "E-commerce": 55,
    "Real Estate": 50,
    "Manufacturing": 38,
    "Retail": 35,
    "Education": 20,
    "Other": 15,
}


def _is_rate_limit_error(exc: Exception) -> bool:
    msg = str(exc).lower()
    markers = (
        "429",
        "too many requests",
        "resourceexhausted",
        "quota",
        "rate limit",
        "rate_limit",
    )
    if any(m in msg for m in markers):
        return True
    try:
        from google.api_core import exceptions as google_exceptions

        if isinstance(exc, google_exceptions.ResourceExhausted):
            return True
    except ImportError:
        pass
    return False


def _wait_for_rate_limit():
    global _last_request_at
    with _rate_lock:
        now = time.monotonic()
        elapsed = now - _last_request_at
        if elapsed < MIN_REQUEST_INTERVAL:
            time.sleep(MIN_REQUEST_INTERVAL - elapsed)
        _last_request_at = time.monotonic()


def _score_locally(lead_data: dict) -> dict:
    """Used only when GEMINI_API_KEY is not configured."""
    company_size_score = SIZE_SCORES.get(lead_data.get("company_size", ""), 8)
    industry_fit_score = INDUSTRY_SCORES.get(lead_data.get("industry", ""), 20)
    budget = lead_data.get("budget_range")
    budget_score = BUDGET_SCORES.get(budget, 25) if budget else 25
    engagement_score = ENGAGEMENT_SCORES.get(lead_data.get("engagement_level", ""), 15)
    source_quality_score = SOURCE_SCORES.get(lead_data.get("lead_source", ""), 25)

    weighted_total = round(
        company_size_score * 0.20
        + industry_fit_score * 0.20
        + budget_score * 0.25
        + engagement_score * 0.20
        + source_quality_score * 0.15,
        1,
    )

    if weighted_total >= 70:
        status = "hot"
    elif weighted_total >= 40:
        status = "warm"
    else:
        status = "cold"

    company = lead_data.get("company_name", "This lead")
    contact = lead_data.get("contact_name", "the contact")
    industry = lead_data.get("industry", "their industry")
    engagement = lead_data.get("engagement_level", "unknown")
    source = lead_data.get("lead_source", "unknown").replace("_", " ")

    hot_recs = (
        f"1. Call {contact} at {company} within 24 hours — this is a high-priority lead.\n"
        f"2. Send a tailored demo invite referencing their {industry} use case.\n"
        f"3. Confirm budget ({lead_data.get('budget_range') or 'TBD'}) and decision timeline.\n"
        f"4. Loop in a senior AE given company size ({lead_data.get('company_size')}).\n"
        f"5. Share a relevant {industry} case study before the first meeting."
    )
    warm_recs = (
        f"1. Email {contact} with value content specific to {industry}.\n"
        f"2. Schedule a discovery call within 5–7 business days.\n"
        f"3. Ask about budget cycle and stakeholders at {company}.\n"
        f"4. Nurture via LinkedIn — they came via {source}.\n"
        f"5. Re-score in 2 weeks if engagement stays at {engagement}."
    )
    cold_recs = (
        f"1. Add {company} to a long-term nurture sequence (monthly touch).\n"
        f"2. Do not assign senior sales time yet — score is {weighted_total}/100.\n"
        f"3. Send one educational resource for {industry}, then pause outbound.\n"
        f"4. Re-qualify if they re-engage or budget changes.\n"
        f"5. Consider disqualifying if no response after 3 nurture emails."
    )
    recs = {"hot": hot_recs, "warm": warm_recs, "cold": cold_recs}[status]

    return {
        "status": status,
        "weighted_total": weighted_total,
        "score_breakdown": {
            "company_size_score": company_size_score,
            "industry_fit_score": industry_fit_score,
            "budget_score": budget_score,
            "engagement_score": engagement_score,
            "source_quality_score": source_quality_score,
        },
        "reasoning": (
            f"[Local rubric — no Gemini API key] {company} scored {weighted_total}/100. "
            f"Strongest factors: {industry} industry fit, {engagement} engagement, "
            f"and {source} as lead source. "
            f"Add GEMINI_API_KEY to .env for full AI analysis."
        ),
        "recommendations": recs,
        "source": "local",
    }


def _rate_limit_pending() -> dict:
    return {
        "status": "pending",
        "weighted_total": 0,
        "score_breakdown": {},
        "reasoning": (
            "Gemini rate limit reached (429 Too Many Requests). "
            "The free tier allows ~15 requests per minute. "
            "Wait 1–2 minutes, then click Re-Qualify with AI."
        ),
        "recommendations": (
            "1. Wait 60–90 seconds for the rate limit to reset.\n"
            "2. Click Re-Qualify with AI on this lead.\n"
            "3. Avoid running seed_data.py while using the app.\n"
            "4. Space bulk imports — one lead every few seconds."
        ),
        "source": "rate_limited",
    }


class QualificationAgent:
    def __init__(self):
        self.model = None
        self.enabled = False
        self._configure()

    def _configure(self):
        # Don't override: variables set by the host (Vercel) or shell win over .env.
        load_dotenv()
        api_key = (os.getenv("GEMINI_API_KEY") or "").strip()
        model_name = os.getenv("GEMINI_MODEL", "gemini-3.5-flash")
        if api_key and api_key != "your_gemini_api_key_here":
            genai.configure(api_key=api_key)
            self.model = genai.GenerativeModel(
                model_name,
                generation_config=genai.GenerationConfig(
                    temperature=0.3,
                    max_output_tokens=2048,
                ),
            )
            self.enabled = True
            logger.info("Gemini enabled with model %s", model_name)
        else:
            self.model = None
            self.enabled = False

    def _strip_markdown_fences(self, text: str) -> str:
        text = text.strip()
        match = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", text)
        if match:
            return match.group(1).strip()
        return text

    def _parse_response(self, text: str) -> dict:
        cleaned = self._strip_markdown_fences(text)
        parsed = json.loads(cleaned)
        parsed["source"] = "gemini"
        return parsed

    def _call_gemini_once(self, prompt: str, retry_hint: str = "") -> str:
        _wait_for_rate_limit()
        full_prompt = f"{prompt}\n\n{retry_hint}" if retry_hint else prompt
        response = self.model.generate_content(
            [SYSTEM_PROMPT, full_prompt],
            request_options={"timeout": REQUEST_TIMEOUT_SEC},
        )
        if not response.text:
            raise ValueError("Empty response from Gemini")
        return response.text

    def _call_gemini_with_retries(self, formatted: str) -> dict:
        last_error = None
        started = time.monotonic()
        for attempt in range(MAX_RETRIES):
            try:
                hint = (
                    "Respond ONLY with the JSON object. No explanation."
                    if attempt > 0
                    else ""
                )
                text = self._call_gemini_once(formatted, retry_hint=hint)
                return self._parse_response(text)
            except json.JSONDecodeError as e:
                last_error = e
                logger.warning("Gemini JSON parse failed (attempt %s): %s", attempt + 1, e)
                continue
            except Exception as e:
                last_error = e
                if _is_rate_limit_error(e):
                    wait = RETRY_BACKOFF_SEC[min(attempt, len(RETRY_BACKOFF_SEC) - 1)]
                    elapsed = time.monotonic() - started
                    if TIME_BUDGET_SEC and elapsed + wait + REQUEST_TIMEOUT_SEC > TIME_BUDGET_SEC:
                        logger.warning(
                            "Gemini rate limited; no time left for another attempt "
                            "(%.0fs used of %.0fs)", elapsed, TIME_BUDGET_SEC,
                        )
                        break
                    logger.warning(
                        "Gemini 429/rate limit (attempt %s/%s), waiting %ss",
                        attempt + 1,
                        MAX_RETRIES,
                        wait,
                    )
                    time.sleep(wait)
                    continue
                logger.error("Gemini error (attempt %s): %s", attempt + 1, e)
                raise

        if last_error and _is_rate_limit_error(last_error):
            return _rate_limit_pending()
        raise last_error or RuntimeError("Gemini qualification failed")

    def qualify_lead(self, lead_data: dict) -> dict:
        self._configure()
        if not self.enabled:
            return _score_locally(lead_data)

        formatted = QUALIFICATION_PROMPT_TEMPLATE.format(
            company_name=lead_data.get("company_name", ""),
            contact_name=lead_data.get("contact_name", ""),
            email=lead_data.get("email", ""),
            industry=lead_data.get("industry", ""),
            company_size=lead_data.get("company_size", ""),
            location=lead_data.get("location", ""),
            annual_revenue=lead_data.get("annual_revenue") or "Not provided",
            budget_range=lead_data.get("budget_range") or "Not provided",
            engagement_level=lead_data.get("engagement_level", ""),
            lead_source=lead_data.get("lead_source", ""),
            additional_notes=lead_data.get("additional_notes") or "None",
        )

        try:
            return self._call_gemini_with_retries(formatted)
        except Exception as e:
            logger.error("Qualification failed for %s: %s", lead_data.get("company_name"), e)
            if _is_rate_limit_error(e):
                return _rate_limit_pending()
            return {
                "status": "pending",
                "weighted_total": 0,
                "score_breakdown": {},
                "reasoning": f"AI qualification failed: {e}. Click Re-Qualify to retry.",
                "recommendations": "1. Wait a moment and click Re-Qualify with AI.\n2. Check GEMINI_API_KEY in backend/.env.",
                "source": "error",
            }


qualification_agent = QualificationAgent()
