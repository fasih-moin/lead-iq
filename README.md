# LeadIQ — AI Lead Qualification Agent

Full-stack app that scores B2B sales leads as **Hot**, **Warm**, or **Cold** using Google Gemini 2.0 Flash across five BANT-style dimensions.

## Stack


| Layer    | Tech                                      |
| -------- | ----------------------------------------- |
| Backend  | Python 3.11+, FastAPI, SQLAlchemy, SQLite |
| AI       | `google-generativeai` (Gemini 1.5 Flash)  |
| Frontend | React 18, Vite, Tailwind CSS, Recharts    |


## Quick start

### 1. Backend

```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
# Edit .env and set GEMINI_API_KEY (get one at https://aistudio.google.com/apikey)
uvicorn main:app --reload --port 8000
```

Optional — seed 15 sample leads:

```bash
python seed_data.py
```

API docs: [http://localhost:8000/docs](http://localhost:8000/docs)

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

App: [http://localhost:5173](http://localhost:5173)

## Environment variables (`backend/.env`)


| Variable         | Description                      |
| ---------------- | -------------------------------- |
| `GEMINI_API_KEY` | Google AI Studio API key         |
| `DATABASE_URL`   | Default `sqlite:///./leads.db`   |
| `CORS_ORIGINS`   | Comma-separated frontend origins |


Without a valid API key, leads still save and qualify using the built-in rubric scorer (same weights as the AI prompt).

## Features

- **Dashboard** — pipeline stats, recent leads, distribution charts
- **Leads** — search, filters, pagination, auto-poll while status is `pending`
- **Add Lead** — slide-over form; background AI qualification on create
- **Lead Detail** — reasoning, recommendations, score breakdown, re-qualify
- **Analytics** — timeline, score histogram, industry/source insights

## API overview


| Method | Path                           | Description                 |
| ------ | ------------------------------ | --------------------------- |
| `GET`  | `/health`                      | DB health check             |
| `POST` | `/api/v1/leads`                | Create lead (async qualify) |
| `GET`  | `/api/v1/leads`                | List with filters           |
| `POST` | `/api/v1/leads/{id}/requalify` | Sync re-qualify             |
| `GET`  | `/api/v1/analytics/summary`    | Dashboard metrics           |


## Project layout

```
lead-qualification-agent/
├── backend/          # FastAPI + SQLite + Gemini agent
└── frontend/         # React SPA
```

## Design system

- Background `#0D1B2A` · Accent `#00A8FF`
- Hot `#00FF9C` · Warm `#F59E0B` · Cold `#6B8CAE`
- Fonts: DM Sans (body), Space Grotesk (headings/numbers)

