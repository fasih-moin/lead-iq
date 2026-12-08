# LeadIQ — AI Lead Qualification Agent

Full-stack app that scores B2B sales leads as **Hot**, **Warm**, or **Cold** using Google Gemini (3.5 Flash by default) across five BANT-style dimensions.

## Stack


| Layer    | Tech                                      |
| -------- | ----------------------------------------- |
| Backend  | Python 3.11+, FastAPI, SQLAlchemy, SQLite (Postgres when deployed) |
| AI       | `google-generativeai` (Gemini 3.5 Flash)  |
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


Without a valid API key, leads qualify using the built-in rubric scorer (personalized per lead, clearly labeled).

### Gemini free tier rate limits

The free tier allows roughly **15 requests per minute**. If you see **429 Too Many Requests** in Google AI Studio:

1. **Do not run `seed_data.py` while the app is open** — both hammer the same API key.
2. Seed uses **6 seconds** between calls (`SEED_DELAY_SEC` in `.env`).
3. After a burst of 429s, **wait 2 minutes**, then run:
   ```bash
   python requalify_pending.py
   ```
4. Use **Re-Qualify with AI** on individual leads — requests are serialized with a 5s minimum gap.

Optional `.env` tuning:

| Variable | Default | Purpose |
|----------|---------|---------|
| `GEMINI_MODEL` | `gemini-3.5-flash` | Model name. `gemini-3.5-flash-lite` scores faster (about 11s vs 19s per lead) |
| `GEMINI_MIN_INTERVAL_SEC` | `5` | Min seconds between API calls |
| `SEED_DELAY_SEC` | `6` | Delay between seed/requalify calls |
| `GEMINI_REQUEST_TIMEOUT_SEC` | `60` | Give up on one Gemini request after this long |
| `GEMINI_TIME_BUDGET_SEC` | `240` on Vercel, else no limit | Max time for one qualification incl. retries; then the lead stays `pending` |
| `QUALIFY_INLINE` | `1` on Vercel, else `0` | Score a new lead before the create request returns instead of in a background task |

## Deploying to Vercel

Deploy as **two Vercel projects** from this repo: the API (`backend/`) and
the web app (`frontend/`). Everything below fits Vercel's free Hobby plan,
Neon's free Postgres and Gemini's free tier.

### 1. API project (`backend/`)

1. At vercel.com/new, import the repo and set **Root Directory** to `backend`.
   Vercel detects FastAPI from `main.py`.
2. **Storage → Create Database → Neon** (free plan, no card), connected to this
   project. It sets `DATABASE_URL`; tables are created on startup. The
   deployment refuses to start without it, because SQLite can't be written to
   on Vercel.
3. Environment variables:
   - `GEMINI_API_KEY`: from https://aistudio.google.com/apikey (free). Without
     it leads are scored by the built-in rubric.
   - `CORS_ORIGINS`: the web project's URL, e.g. `https://leadiq.vercel.app`
     (comma-separate several; no trailing slash).
4. Optional sample data: run `python seed_data.py` locally with
   `DATABASE_URL` set to the Neon connection string.

On Vercel a new lead is scored before the create request returns (about
10–20s with Gemini), because Vercel doesn't guarantee that background tasks
finish once the response has been sent.

### 2. Web project (`frontend/`)

1. Import the repo again with **Root Directory** `frontend`. Vercel detects
   Vite; `frontend/vercel.json` sends deep links like `/leads/3` to the app.
2. Set `VITE_API_URL` to the API project's URL, e.g.
   `https://leadiq-api.vercel.app` (no `/api/v1`). It's read at build time, so
   redeploy after changing it.
3. Add this project's URL to the API's `CORS_ORIGINS` and redeploy the API.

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

