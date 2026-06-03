from datetime import datetime, timedelta
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from database import get_db
from models import Lead
from schemas import AnalyticsSummary, LeadResponse

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/summary", response_model=AnalyticsSummary)
def get_summary(db: Session = Depends(get_db)):
    total = db.query(Lead).count()
    hot_count = db.query(Lead).filter(Lead.qualification_status == "hot").count()
    warm_count = db.query(Lead).filter(Lead.qualification_status == "warm").count()
    cold_count = db.query(Lead).filter(Lead.qualification_status == "cold").count()
    pending_count = db.query(Lead).filter(Lead.qualification_status == "pending").count()

    qualified_total = hot_count + warm_count + cold_count
    hot_percentage = (hot_count / qualified_total * 100) if qualified_total else 0.0
    warm_percentage = (warm_count / qualified_total * 100) if qualified_total else 0.0
    cold_percentage = (cold_count / qualified_total * 100) if qualified_total else 0.0

    avg_result = (
        db.query(func.avg(Lead.qualification_score))
        .filter(Lead.qualification_status != "pending")
        .filter(Lead.qualification_score.isnot(None))
        .scalar()
    )
    avg_qualification_score = float(avg_result or 0)

    industry_rows = (
        db.query(Lead.industry, func.count(Lead.id).label("count"))
        .group_by(Lead.industry)
        .order_by(func.count(Lead.id).desc())
        .limit(5)
        .all()
    )
    top_industries = [{"industry": r[0], "count": r[1]} for r in industry_rows]

    source_rows = (
        db.query(Lead.lead_source, func.count(Lead.id).label("count"))
        .group_by(Lead.lead_source)
        .order_by(func.count(Lead.id).desc())
        .all()
    )
    leads_by_source = [{"source": r[0], "count": r[1]} for r in source_rows]

    recent_hot = (
        db.query(Lead)
        .filter(Lead.qualification_status == "hot")
        .order_by(Lead.qualified_at.desc())
        .limit(5)
        .all()
    )

    return AnalyticsSummary(
        total_leads=total,
        hot_count=hot_count,
        warm_count=warm_count,
        cold_count=cold_count,
        pending_count=pending_count,
        hot_percentage=round(hot_percentage, 1),
        warm_percentage=round(warm_percentage, 1),
        cold_percentage=round(cold_percentage, 1),
        avg_qualification_score=round(avg_qualification_score, 1),
        top_industries=top_industries,
        leads_by_source=leads_by_source,
        recent_hot_leads=[LeadResponse.model_validate(l) for l in recent_hot],
    )


@router.get("/score-distribution")
def get_score_distribution(db: Session = Depends(get_db)):
    buckets = {"0-20": 0, "21-40": 0, "41-60": 0, "61-80": 0, "81-100": 0}
    leads = (
        db.query(Lead.qualification_score)
        .filter(Lead.qualification_score.isnot(None))
        .all()
    )
    for (score,) in leads:
        if score is None:
            continue
        if score <= 20:
            buckets["0-20"] += 1
        elif score <= 40:
            buckets["21-40"] += 1
        elif score <= 60:
            buckets["41-60"] += 1
        elif score <= 80:
            buckets["61-80"] += 1
        else:
            buckets["81-100"] += 1
    return buckets


@router.get("/timeline")
def get_timeline(db: Session = Depends(get_db)):
    today = datetime.utcnow().date()
    start = today - timedelta(days=29)
    result = []
    for i in range(30):
        day = start + timedelta(days=i)
        day_start = datetime.combine(day, datetime.min.time())
        day_end = datetime.combine(day, datetime.max.time())
        total = (
            db.query(Lead)
            .filter(Lead.created_at >= day_start, Lead.created_at <= day_end)
            .count()
        )
        hot = (
            db.query(Lead)
            .filter(
                Lead.created_at >= day_start,
                Lead.created_at <= day_end,
                Lead.qualification_status == "hot",
            )
            .count()
        )
        warm = (
            db.query(Lead)
            .filter(
                Lead.created_at >= day_start,
                Lead.created_at <= day_end,
                Lead.qualification_status == "warm",
            )
            .count()
        )
        cold = (
            db.query(Lead)
            .filter(
                Lead.created_at >= day_start,
                Lead.created_at <= day_end,
                Lead.qualification_status == "cold",
            )
            .count()
        )
        result.append(
            {
                "date": day.isoformat(),
                "total": total,
                "hot": hot,
                "warm": warm,
                "cold": cold,
            }
        )
    return result
