"""Re-qualify all pending leads via Gemini (respects rate limits)."""
import os
import time
from datetime import datetime

from database import SessionLocal, init_db
from models import Lead
from agent import qualification_agent
from routes.leads import _lead_to_dict, _apply_qualification


def main():
    init_db()
    db = SessionLocal()
    try:
        pending = db.query(Lead).filter(Lead.qualification_status == "pending").all()
    finally:
        db.close()

    if not pending:
        print("No pending leads to re-qualify.")
        return

    print(f"Re-qualifying {len(pending)} pending lead(s)...")
    delay = float(os.getenv("SEED_DELAY_SEC", "6"))

    for i, lead in enumerate(pending):
        print(f"  {i + 1}/{len(pending)}: {lead.company_name}...")
        result = qualification_agent.qualify_lead(_lead_to_dict(lead))
        _apply_qualification(lead.id, result)
        src = result.get("source", "?")
        print(f"    → {result.get('status')} ({src})")
        if i < len(pending) - 1:
            time.sleep(delay)

    print("Done.")


if __name__ == "__main__":
    main()
