from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, Text, DateTime
from database import Base


class Lead(Base):
    __tablename__ = "leads"

    id = Column(Integer, primary_key=True, autoincrement=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    company_name = Column(String(255), nullable=False)
    contact_name = Column(String(255), nullable=False)
    email = Column(String(255), nullable=False, unique=True, index=True)
    phone = Column(String(50), nullable=True)
    website = Column(String(500), nullable=True)

    company_size = Column(String(50), nullable=False)
    industry = Column(String(100), nullable=False)
    location = Column(String(200), nullable=False)
    annual_revenue = Column(String(50), nullable=True)
    budget_range = Column(String(50), nullable=True)
    engagement_level = Column(String(20), nullable=False)
    lead_source = Column(String(50), nullable=False)
    additional_notes = Column(Text, nullable=True)

    qualification_status = Column(String(20), default="pending")
    qualification_score = Column(Float, nullable=True)
    score_breakdown = Column(Text, nullable=True)
    ai_reasoning = Column(Text, nullable=True)
    recommendations = Column(Text, nullable=True)
    qualified_at = Column(DateTime, nullable=True)
