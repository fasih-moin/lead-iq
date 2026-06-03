SYSTEM_PROMPT = """You are an expert B2B sales qualification analyst with 15 years of experience
evaluating leads for enterprise software companies. You score leads using the
BANT framework. You are precise, data-driven, and always respond in valid JSON
with no text outside the JSON object."""

QUALIFICATION_PROMPT_TEMPLATE = """Analyze this B2B sales lead and return a qualification score and classification.

LEAD DATA:
- Company: {company_name}
- Contact: {contact_name}
- Email: {email}
- Industry: {industry}
- Company Size: {company_size} employees
- Location: {location}
- Annual Revenue: {annual_revenue}
- Budget Range: {budget_range}
- Engagement Level: {engagement_level}
- Lead Source: {lead_source}
- Additional Notes: {additional_notes}

SCORING INSTRUCTIONS:
Score each of the 5 dimensions from 0 to 100 using the rubric below,
then compute weighted_total using the weights shown.

1. company_size_score (weight 0.20):
   "1000+" → 95  |  "501-1000" → 80  |  "201-500" → 62  |
   "51-200" → 42  |  "11-50" → 22  |  "1-10" → 8

2. industry_fit_score (weight 0.20):
   SaaS, FinTech → 85-100  |  Healthcare, Consulting → 65-80  |
   E-commerce, Real Estate → 45-64  |  Manufacturing, Retail → 30-44  |
   Education, Other → 10-29

3. budget_score (weight 0.25):
   "$500K+" → 95  |  "$100K-$500K" → 78  |  "$25K-$100K" → 55  |
   "$5K-$25K" → 30  |  "<$5K" → 8  |  Not provided → 25

4. engagement_score (weight 0.20):
   "high" → 90  |  "medium" → 55  |  "low" → 15

5. source_quality_score (weight 0.15):
   "referral" → 95  |  "inbound_call" → 80  |  "trade_show" → 65  |
   "website" → 52  |  "email_campaign" → 40  |  "social_media" → 28  |
   "cold_outreach" → 15

CLASSIFICATION (based on weighted_total):
"hot"  if weighted_total >= 70
"warm" if weighted_total >= 40 and < 70
"cold" if weighted_total < 40

REQUIRED JSON RESPONSE (no other text):
{{
  "status": "hot" | "warm" | "cold",
  "weighted_total": <number 0-100, 1 decimal place>,
  "score_breakdown": {{
    "company_size_score": <int>,
    "industry_fit_score": <int>,
    "budget_score": <int>,
    "engagement_score": <int>,
    "source_quality_score": <int>
  }},
  "reasoning": "<3-5 sentences explaining this classification. Reference the actual company name, specific data points, and which factors drove the score up or down.>",
  "recommendations": "<Numbered list of 5 specific, actionable next steps tailored to this exact lead and its classification. Include urgency guidance for hot leads, nurture tactics for warm, and re-engagement or disqualify advice for cold.>"
}}"""
