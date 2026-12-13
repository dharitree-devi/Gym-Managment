from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings
from app.db.base import Base

# Engine with connection pooling. pool_pre_ping=True checks connection liveness
# before use so stale PostgreSQL connections are recycled automatically.
engine = create_engine(settings.DATABASE_URL, pool_pre_ping=True)

# Session factory. autocommit/autoflush=False gives explicit control over
# transactions — important for tenant-isolated writes.
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db():
    """FastAPI dependency that yields a DB session and closes it after the request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()