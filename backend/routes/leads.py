import json
import os
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, func

from database import SessionLocal, get_db
from models import Lead
from schemas import LeadCreate, LeadUpdate, LeadResponse
from agent import qualification_agent

router = APIRouter(prefix="/leads", tags=["leads"])

# Vercel doesn't promise that FastAPI background tasks finish once the response
# is sent, so a new lead could stay "pending" for good. There (or with
# QUALIFY_INLINE=1) the lead is scored before the create request returns.
QUALIFY_INLINE = os.getenv("QUALIFY_INLINE", "1" if os.getenv("VERCEL") else "0") == "1"


def _lead_to_dict(lead: Lead) -> dict:
    return {
        "company_name": lead.company_name,
        "contact_name": lead.contact_name,
        "email": lead.email,
        "industry": lead.industry,
        "company_size": lead.company_size,
        "location": lead.location,
        "annual_revenue": lead.annual_revenue,
        "budget_range": lead.budget_range,
        "engagement_level": lead.engagement_level,
        "lead_source": lead.lead_source,
        "additional_notes": lead.additional_notes,
    }


def _apply_qualification(lead_id: int, result: dict):
    db = SessionLocal()
    try:
        lead = db.query(Lead).filter(Lead.id == lead_id).first()
        if not lead:
            return
        status = result.get("status", "pending")
        if status not in ("hot", "warm", "cold"):
            status = "pending"
        lead.qualification_status = status
        if status == "pending":
            lead.qualification_score = None
            lead.score_breakdown = None
            lead.qualified_at = None
        else:
            lead.qualification_score = float(result.get("weighted_total", 0))
            breakdown = result.get("score_breakdown", {})
            lead.score_breakdown = json.dumps(breakdown) if breakdown else None
            lead.qualified_at = datetime.utcnow()
        lead.ai_reasoning = result.get("reasoning")
        lead.recommendations = result.get("recommendations")
        lead.updated_at = datetime.utcnow()
        db.commit()
    finally:
        db.close()


def _qualify_background(lead_id: int):
    db = SessionLocal()
    try:
        lead = db.query(Lead).filter(Lead.id == lead_id).first()
        if not lead:
            return
        result = qualification_agent.qualify_lead(_lead_to_dict(lead))
    finally:
        db.close()
    _apply_qualification(lead_id, result)


@router.post("", response_model=LeadResponse, status_code=201)
def create_lead(
    payload: LeadCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    lead = Lead(
        **payload.model_dump(),
        qualification_status="pending",
    )
    db.add(lead)
    try:
        db.commit()
        db.refresh(lead)
    except Exception as e:
        db.rollback()
        if "UNIQUE constraint failed" in str(e) or "unique" in str(e).lower():
            raise HTTPException(status_code=400, detail="Email already exists")
        raise
    if QUALIFY_INLINE:
        _qualify_background(lead.id)
        db.refresh(lead)
    else:
        background_tasks.add_task(_qualify_background, lead.id)
    return lead


@router.get("")
def list_leads(
    status: Optional[str] = None,
    industry: Optional[str] = None,
    source: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = db.query(Lead)
    if status:
        query = query.filter(Lead.qualification_status == status)
    if industry:
        query = query.filter(Lead.industry == industry)
    if source:
        query = query.filter(Lead.lead_source == source)
    if search:
        term = f"%{search.lower()}%"
        query = query.filter(
            or_(
                func.lower(Lead.company_name).like(term),
                func.lower(Lead.contact_name).like(term),
                func.lower(Lead.email).like(term),
            )
        )
    total = query.count()
    total_pages = max(1, (total + per_page - 1) // per_page)
    leads = (
        query.order_by(Lead.created_at.desc())
        .offset((page - 1) * per_page)
        .limit(per_page)
        .all()
    )
    return {
        "leads": [LeadResponse.model_validate(l) for l in leads],
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": total_pages,
    }


@router.get("/{lead_id}", response_model=LeadResponse)
def get_lead(lead_id: int, db: Session = Depends(get_db)):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead


@router.put("/{lead_id}", response_model=LeadResponse)
def update_lead(lead_id: int, payload: LeadUpdate, db: Session = Depends(get_db)):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(lead, field, value)
    lead.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(lead)
    return lead


@router.delete("/{lead_id}", status_code=204)
def delete_lead(lead_id: int, db: Session = Depends(get_db)):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    db.delete(lead)
    db.commit()
    return None


@router.post("/{lead_id}/requalify", response_model=LeadResponse)
def requalify_lead(lead_id: int, db: Session = Depends(get_db)):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    result = qualification_agent.qualify_lead(_lead_to_dict(lead))
    status = result.get("status", "pending")
    if status not in ("hot", "warm", "cold"):
        status = "pending"
    lead.qualification_status = status
    if status == "pending":
        lead.qualification_score = None
        lead.score_breakdown = None
        lead.qualified_at = None
    else:
        lead.qualification_score = float(result.get("weighted_total", 0))
        breakdown = result.get("score_breakdown", {})
        lead.score_breakdown = json.dumps(breakdown) if breakdown else None
        lead.qualified_at = datetime.utcnow()
    lead.ai_reasoning = result.get("reasoning")
    lead.recommendations = result.get("recommendations")
    lead.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(lead)
    return lead
