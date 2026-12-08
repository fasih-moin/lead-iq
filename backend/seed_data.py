import json
import os
import time
from datetime import datetime

from database import SessionLocal, init_db
from models import Lead
from agent import qualification_agent

SAMPLE_LEADS = [
    # HOT leads (5)
    {
        "company_name": "CloudScale Systems",
        "contact_name": "Jennifer Walsh",
        "email": "jwalsh@cloudscale.io",
        "phone": "+1-415-555-0101",
        "website": "https://cloudscale.io",
        "company_size": "1000+",
        "industry": "SaaS",
        "location": "San Francisco, CA",
        "annual_revenue": "$50M+",
        "budget_range": "$500K+",
        "engagement_level": "high",
        "lead_source": "referral",
        "additional_notes": "CEO referred by existing enterprise customer. Demo scheduled next week.",
    },
    {
        "company_name": "FinEdge Capital",
        "contact_name": "Marcus Chen",
        "email": "mchen@finedge.com",
        "phone": "+1-212-555-0102",
        "company_size": "501-1000",
        "industry": "FinTech",
        "location": "New York, NY",
        "annual_revenue": "$10M-$50M",
        "budget_range": "$100K-$500K",
        "engagement_level": "high",
        "lead_source": "inbound_call",
        "additional_notes": "Requested pricing for 500 seats. Legal review in progress.",
    },
    {
        "company_name": "DataPulse Analytics",
        "contact_name": "Priya Sharma",
        "email": "priya@datapulse.ai",
        "company_size": "201-500",
        "industry": "SaaS",
        "location": "Austin, TX",
        "annual_revenue": "$10M-$50M",
        "budget_range": "$100K-$500K",
        "engagement_level": "high",
        "lead_source": "referral",
        "additional_notes": "VP Sales wants Q1 close. Strong product fit confirmed.",
    },
    {
        "company_name": "HealthBridge Pro",
        "contact_name": "Dr. Emily Torres",
        "email": "etorres@healthbridgepro.com",
        "company_size": "501-1000",
        "industry": "Healthcare",
        "location": "Boston, MA",
        "annual_revenue": "$50M+",
        "budget_range": "$500K+",
        "engagement_level": "high",
        "lead_source": "trade_show",
        "additional_notes": "Met at HIMSS. Compliance team already engaged.",
    },
    {
        "company_name": "Acme Corp",
        "contact_name": "Sarah Johnson",
        "email": "sarah@acmecorp.com",
        "company_size": "201-500",
        "industry": "SaaS",
        "location": "San Francisco, CA",
        "annual_revenue": "$10M-$50M",
        "budget_range": "$25K-$100K",
        "engagement_level": "high",
        "lead_source": "referral",
        "additional_notes": "Reached out after our webinar. Has a Q1 budget cycle deadline.",
    },
    # WARM leads (5)
    {
        "company_name": "RetailMax Group",
        "contact_name": "Tom Bradley",
        "email": "tbradley@retailmax.com",
        "company_size": "51-200",
        "industry": "Retail",
        "location": "Chicago, IL",
        "annual_revenue": "$1M-$10M",
        "budget_range": "$25K-$100K",
        "engagement_level": "medium",
        "lead_source": "website",
        "additional_notes": "Downloaded whitepaper. Interested but no timeline yet.",
    },
    {
        "company_name": "EduLearn Platform",
        "contact_name": "Lisa Park",
        "email": "lpark@edulearn.edu",
        "company_size": "11-50",
        "industry": "Education",
        "location": "Portland, OR",
        "annual_revenue": "$500K-$1M",
        "budget_range": "$5K-$25K",
        "engagement_level": "medium",
        "lead_source": "email_campaign",
        "additional_notes": "Opened last 3 emails. Budget approval needed from board.",
    },
    {
        "company_name": "PropertyWise Realty",
        "contact_name": "James Okonkwo",
        "email": "jokonkwo@propertywise.com",
        "company_size": "51-200",
        "industry": "Real Estate",
        "location": "Miami, FL",
        "annual_revenue": "$1M-$10M",
        "budget_range": "$5K-$25K",
        "engagement_level": "medium",
        "lead_source": "trade_show",
        "additional_notes": "Evaluating 2 competitors. Follow up in 30 days.",
    },
    {
        "company_name": "ConsultPro Partners",
        "contact_name": "Anna Kowalski",
        "email": "akowalski@consultpro.com",
        "company_size": "51-200",
        "industry": "Consulting",
        "location": "Denver, CO",
        "annual_revenue": "$1M-$10M",
        "budget_range": "$25K-$100K",
        "engagement_level": "medium",
        "lead_source": "website",
        "additional_notes": "Needs ROI case study before moving forward.",
    },
    {
        "company_name": "ShopStream Commerce",
        "contact_name": "David Kim",
        "email": "dkim@shopstream.co",
        "company_size": "11-50",
        "industry": "E-commerce",
        "location": "Seattle, WA",
        "annual_revenue": "$500K-$1M",
        "budget_range": "$5K-$25K",
        "engagement_level": "medium",
        "lead_source": "social_media",
        "additional_notes": "LinkedIn engagement. Small team, growing fast.",
    },
    # COLD leads (5)
    {
        "company_name": "TinyStart Labs",
        "contact_name": "Mike Stevens",
        "email": "mike@tinystart.dev",
        "company_size": "1-10",
        "industry": "Other",
        "location": "Remote",
        "annual_revenue": "<$100K",
        "budget_range": "<$5K",
        "engagement_level": "low",
        "lead_source": "cold_outreach",
        "additional_notes": "No response to 3 follow-ups.",
    },
    {
        "company_name": "OldMill Manufacturing",
        "contact_name": "Bob Henderson",
        "email": "bhenderson@oldmill.com",
        "company_size": "11-50",
        "industry": "Manufacturing",
        "location": "Detroit, MI",
        "annual_revenue": "$100K-$500K",
        "budget_range": "<$5K",
        "engagement_level": "low",
        "lead_source": "cold_outreach",
        "additional_notes": "Not a fit for cloud solution. Legacy on-prem only.",
    },
    {
        "company_name": "BudgetBooks Inc",
        "contact_name": "Carol White",
        "email": "cwhite@budgetbooks.com",
        "company_size": "1-10",
        "industry": "Education",
        "location": "Rural Ohio",
        "budget_range": "<$5K",
        "engagement_level": "low",
        "lead_source": "social_media",
        "additional_notes": "Student project inquiry, not a business buyer.",
    },
    {
        "company_name": "SpamBusters LLC",
        "contact_name": "Test User",
        "email": "test@spambusters.fake",
        "company_size": "1-10",
        "industry": "Other",
        "location": "Unknown",
        "engagement_level": "low",
        "lead_source": "cold_outreach",
        "additional_notes": "Invalid contact info provided.",
    },
    {
        "company_name": "NoBudget Co",
        "contact_name": "Free Trial Only",
        "email": "free@nobudget.co",
        "company_size": "1-10",
        "industry": "Retail",
        "location": "Las Vegas, NV",
        "annual_revenue": "<$100K",
        "budget_range": "<$5K",
        "engagement_level": "low",
        "lead_source": "website",
        "additional_notes": "Only wants free tier. No purchase intent.",
    },
]


def main():
    init_db()
    db = SessionLocal()
    results = []

    try:
        db.query(Lead).delete()
        db.commit()

        for i, data in enumerate(SAMPLE_LEADS):
            print(f"Qualifying {i + 1}/15: {data['company_name']}...")
            result = qualification_agent.qualify_lead(data)
            status = result.get("status", "pending")
            if status not in ("hot", "warm", "cold"):
                status = "pending"

            lead = Lead(
                **data,
                qualification_status=status,
                qualification_score=float(result.get("weighted_total", 0)),
                score_breakdown=json.dumps(result.get("score_breakdown", {}))
                if result.get("score_breakdown")
                else None,
                ai_reasoning=result.get("reasoning"),
                recommendations=result.get("recommendations"),
                qualified_at=datetime.utcnow()
                if status in ("hot", "warm", "cold")
                else None,
            )
            db.add(lead)
            db.commit()
            results.append(
                {
                    "company": data["company_name"],
                    "status": status,
                    "score": result.get("weighted_total", 0),
                    "source": result.get("source", "?"),
                }
            )
            delay = float(os.getenv("SEED_DELAY_SEC", "6"))
            if i < len(SAMPLE_LEADS) - 1:
                print(f"  → {status} ({result.get('source', '?')}), waiting {delay}s for rate limit...")
                time.sleep(delay)
    finally:
        db.close()

    print("\n" + "=" * 70)
    print(f"{'Company':<30} {'Status':<10} {'Score':>8}  {'Source':<12}")
    print("=" * 70)
    for r in results:
        print(
            f"{r['company']:<30} {r['status']:<10} {r['score']:>8.1f}  {r.get('source', '?'):<12}"
        )
    print("=" * 70)
    gemini_count = sum(1 for r in results if r.get("source") == "gemini")
    print(f"Seeded {len(results)} leads — {gemini_count} qualified via Gemini AI.")
    if gemini_count < len(results):
        print(
            "Some leads stayed pending (rate limit). Wait 2 min, then run:\n"
            "  python requalify_pending.py"
        )


if __name__ == "__main__":
    main()
