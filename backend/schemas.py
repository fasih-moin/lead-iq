import re
from typing import Optional
from pydantic import BaseModel, ConfigDict, field_validator, computed_field


COMPANY_SIZES = {"1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"}
ENGAGEMENT_LEVELS = {"low", "medium", "high"}
LEAD_SOURCES = {
    "referral",
    "website",
    "inbound_call",
    "cold_outreach",
    "trade_show",
    "social_media",
    "email_campaign",
    "other",
}
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class LeadCreate(BaseModel):
    company_name: str
    contact_name: str
    email: str
    phone: Optional[str] = None
    website: Optional[str] = None
    company_size: str
    industry: str
    location: str
    annual_revenue: Optional[str] = None
    budget_range: Optional[str] = None
    engagement_level: str
    lead_source: str
    additional_notes: Optional[str] = None

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        if not EMAIL_PATTERN.match(v):
            raise ValueError("Invalid email format")
        return v.lower().strip()

    @field_validator("company_size")
    @classmethod
    def validate_company_size(cls, v: str) -> str:
        if v not in COMPANY_SIZES:
            raise ValueError(f"company_size must be one of: {', '.join(sorted(COMPANY_SIZES))}")
        return v

    @field_validator("engagement_level")
    @classmethod
    def validate_engagement(cls, v: str) -> str:
        if v not in ENGAGEMENT_LEVELS:
            raise ValueError(f"engagement_level must be one of: {', '.join(sorted(ENGAGEMENT_LEVELS))}")
        return v

    @field_validator("lead_source")
    @classmethod
    def validate_lead_source(cls, v: str) -> str:
        if v not in LEAD_SOURCES:
            raise ValueError(f"lead_source must be one of: {', '.join(sorted(LEAD_SOURCES))}")
        return v

    @field_validator("company_name", "contact_name")
    @classmethod
    def strip_and_validate_names(cls, v: str) -> str:
        stripped = v.strip()
        if not stripped:
            raise ValueError("Field cannot be empty")
        return stripped


class LeadUpdate(BaseModel):
    company_name: Optional[str] = None
    contact_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    website: Optional[str] = None
    company_size: Optional[str] = None
    industry: Optional[str] = None
    location: Optional[str] = None
    annual_revenue: Optional[str] = None
    budget_range: Optional[str] = None
    engagement_level: Optional[str] = None
    lead_source: Optional[str] = None
    additional_notes: Optional[str] = None

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        if not EMAIL_PATTERN.match(v):
            raise ValueError("Invalid email format")
        return v.lower().strip()

    @field_validator("company_size")
    @classmethod
    def validate_company_size(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v not in COMPANY_SIZES:
            raise ValueError(f"company_size must be one of: {', '.join(sorted(COMPANY_SIZES))}")
        return v

    @field_validator("engagement_level")
    @classmethod
    def validate_engagement(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v not in ENGAGEMENT_LEVELS:
            raise ValueError(f"engagement_level must be one of: {', '.join(sorted(ENGAGEMENT_LEVELS))}")
        return v

    @field_validator("lead_source")
    @classmethod
    def validate_lead_source(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v not in LEAD_SOURCES:
            raise ValueError(f"lead_source must be one of: {', '.join(sorted(LEAD_SOURCES))}")
        return v

    @field_validator("company_name", "contact_name")
    @classmethod
    def strip_names(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        stripped = v.strip()
        if not stripped:
            raise ValueError("Field cannot be empty")
        return stripped


class LeadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: Optional[object] = None
    updated_at: Optional[object] = None
    company_name: str
    contact_name: str
    email: str
    phone: Optional[str] = None
    website: Optional[str] = None
    company_size: str
    industry: str
    location: str
    annual_revenue: Optional[str] = None
    budget_range: Optional[str] = None
    engagement_level: str
    lead_source: str
    additional_notes: Optional[str] = None
    qualification_status: str
    qualification_score: Optional[float] = None
    score_breakdown: Optional[str] = None
    ai_reasoning: Optional[str] = None
    recommendations: Optional[str] = None
    qualified_at: Optional[object] = None

    @computed_field
    @property
    def status_color(self) -> str:
        colors = {
            "hot": "green",
            "warm": "amber",
            "cold": "blue",
            "pending": "gray",
        }
        return colors.get(self.qualification_status, "gray")


class AnalyticsSummary(BaseModel):
    total_leads: int
    hot_count: int
    warm_count: int
    cold_count: int
    pending_count: int
    hot_percentage: float
    warm_percentage: float
    cold_percentage: float
    avg_qualification_score: float
    top_industries: list[dict]
    leads_by_source: list[dict]
    recent_hot_leads: list[LeadResponse]


class QualificationResult(BaseModel):
    status: str
    score: float
    score_breakdown: dict
    reasoning: str
    recommendations: str
