from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, declarative_base
from pgvector.sqlalchemy import Vector  # noqa: F401 — registers pgvector type
from app.config import settings

# Normalize to psycopg2 regardless of what driver the .env URL specifies
_raw_url = settings.DATABASE_URL
if "postgresql" in _raw_url:
    _raw_url = "postgresql+psycopg2://" + _raw_url.split("://", 1)[1]
engine = create_engine(_raw_url, pool_pre_ping=True)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def check_db_connection() -> bool:
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except Exception:
        return False


def _migrate_vector_dims():
    """One-time: resize vector columns from 1536 → 7.

    Checks the current dimension first — skips entirely if already vector(7)
    so it never drops data on subsequent restarts.
    """
    try:
        with engine.connect() as conn:
            row = conn.execute(text(
                "SELECT atttypmod FROM pg_attribute "
                "WHERE attrelid='houses'::regclass "
                "AND attname='house_vector' AND NOT attisdropped"
            )).fetchone()
    except Exception:
        return  # Table not yet created — create_all handles it

    # atttypmod for pgvector stores the declared dimension directly.
    # If it's already 7 (or column is missing → create_all creates it right), skip.
    if row is None or row[0] == 7:
        return

    stmts = [
        "ALTER TABLE houses DROP COLUMN IF EXISTS house_vector",
        "ALTER TABLE houses ADD COLUMN house_vector vector(7)",
        "ALTER TABLE user_preference_stats DROP COLUMN IF EXISTS saved_vector_sum",
        "ALTER TABLE user_preference_stats ADD COLUMN saved_vector_sum vector(7)",
        "ALTER TABLE user_preference_stats DROP COLUMN IF EXISTS clicked_vector_sum",
        "ALTER TABLE user_preference_stats ADD COLUMN clicked_vector_sum vector(7)",
        "ALTER TABLE user_preference_stats DROP COLUMN IF EXISTS dismissed_vector_sum",
        "ALTER TABLE user_preference_stats ADD COLUMN dismissed_vector_sum vector(7)",
        "ALTER TABLE user_preference_stats DROP COLUMN IF EXISTS preference_vector",
        "ALTER TABLE user_preference_stats ADD COLUMN preference_vector vector(7)",
    ]
    try:
        with engine.begin() as conn:
            for stmt in stmts:
                conn.execute(text(stmt))
    except Exception as e:
        print(f"[migrate_vector_dims] {e}")


def _restore_null_vectors():
    """Recompute house_vector for any house whose vector is NULL.

    Runs at startup to recover from a prior migration that wiped vector data.
    """
    from app.services.normalization_service import recompute_all_vectors
    db = SessionLocal()
    try:
        from app.models.models import House
        null_count = db.query(House).filter(House.house_vector.is_(None)).count()
        if null_count:
            print(f"[init_db] Recomputing {null_count} NULL house vector(s)…")
            recompute_all_vectors(db)
    finally:
        db.close()


def init_db():
    from app.models import models  # noqa — import triggers model registration against Base
    Base.metadata.create_all(bind=engine)
    _migrate_vector_dims()
    _restore_null_vectors()
