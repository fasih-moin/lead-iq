import json
import os
import re
import time
import google.generativeai as genai
from dotenv import load_dotenv
from prompts import SYSTEM_PROMPT, QUALIFICATION_PROMPT_TEMPLATE

load_dotenv()

FALLBACK_RESULT = {
    "status": "pending",
    "weighted_total": 0,
    "score_breakdown": {},
    "reasoning": "AI qualification failed. Please review manually.",
    "recommendations": "Manual review required.",
}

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


def _score_locally(lead_data: dict) -> dict:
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
            f"{company} was scored using the BANT rubric. "
            f"Weighted total is {weighted_total}/100 based on company size, industry fit, "
            f"budget, engagement ({lead_data.get('engagement_level')}), and lead source "
            f"({lead_data.get('lead_source')})."
        ),
        "recommendations": (
            "1. Review qualification breakdown.\n"
            "2. Schedule follow-up based on status.\n"
            "3. Personalize outreach to industry.\n"
            "4. Confirm budget and timeline.\n"
            "5. Log activity in CRM."
        ),
    }


class QualificationAgent:
    def __init__(self):
        self.model = None
        self.enabled = False
        self._configure()

    def _configure(self):
        load_dotenv(override=True)
        api_key = (os.getenv("GEMINI_API_KEY") or "").strip()
        if api_key and api_key != "your_gemini_api_key_here":
            genai.configure(api_key=api_key)
            self.model = genai.GenerativeModel(
                "gemini-2.0-flash",
                generation_config=genai.GenerationConfig(
                    temperature=0.3,
                    max_output_tokens=2048,
                ),
            )
            self.enabled = True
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
        return json.loads(cleaned)

    def _call_gemini(self, prompt: str, retry_hint: str = "") -> str:
        full_prompt = prompt
        if retry_hint:
            full_prompt = f"{prompt}\n\n{retry_hint}"

        response = self.model.generate_content(
            [SYSTEM_PROMPT, full_prompt],
        )
        return response.text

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

        for attempt in range(2):
            try:
                try:
                    from google.api_core import exceptions as google_exceptions
                except ImportError:
                    google_exceptions = None

                try:
                    text = self._call_gemini(
                        formatted,
                        retry_hint="Respond ONLY with the JSON object. No explanation."
                        if attempt == 1
                        else "",
                    )
                except Exception as e:
                    if (
                        google_exceptions
                        and isinstance(e, google_exceptions.ResourceExhausted)
                        and attempt == 0
                    ):
                        time.sleep(60)
                        text = self._call_gemini(formatted)
                    else:
                        raise

                return self._parse_response(text)
            except json.JSONDecodeError:
                if attempt == 1:
                    return _score_locally(lead_data)
                continue
            except Exception:
                if attempt == 1:
                    return _score_locally(lead_data)
                continue

        return _score_locally(lead_data)


qualification_agent = QualificationAgent()
