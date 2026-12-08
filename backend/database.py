import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = (os.getenv("DATABASE_URL") or "").strip()

if not DATABASE_URL:
    if os.getenv("VERCEL"):
        # Deployed files are read-only on Vercel and /tmp is per-instance and
        # temporary, so leads would vanish. Neon from the Vercel Marketplace
        # sets DATABASE_URL for you.
        raise RuntimeError("Set DATABASE_URL (Postgres) for the Vercel deployment.")
    DATABASE_URL = "sqlite:///./leads.db"

# Hosted Postgres providers hand out postgres://; SQLAlchemy only accepts postgresql://.
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = "postgresql://" + DATABASE_URL[len("postgres://"):]

_is_sqlite = DATABASE_URL.startswith("sqlite")

engine = create_engine(
    DATABASE_URL,
    # check_same_thread is a SQLite-only option; psycopg2 rejects it.
    connect_args={"check_same_thread": False} if _is_sqlite else {},
    # Hosted Postgres closes idle connections; test each one before use.
    pool_pre_ping=not _is_sqlite,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    Base.metadata.create_all(bind=engine)
