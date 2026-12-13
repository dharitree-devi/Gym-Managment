import os
from datetime import datetime, timedelta, timezone
from typing import Any

# Set a safe SQLite URL before importing app.db.session so module-level engine
# creation never attempts to reach a live PostgreSQL server during tests.
os.environ.setdefault("DATABASE_URL", "sqlite+pysqlite:///:memory:")
os.environ.setdefault("SECRET_KEY", "test-secret-key-not-for-production")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

import app.models  # noqa: F401
from app.core.security import create_access_token, get_password_hash
from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.models.gym import Gym
from app.models.member import Member
from app.models.trainer import Trainer
from app.models.user import User, UserRole

TEST_DATABASE_URL = "sqlite+pysqlite:///:memory:"


@pytest.fixture()
def db_session() -> Session:
    """Create a fresh in-memory SQLite database with FK enforcement per test."""
    engine = create_engine(
        TEST_DATABASE_URL,
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(engine, "connect")
    def _set_sqlite_pragma(dbapi_connection: Any, _connection_record: Any) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


@pytest.fixture()
def client(db_session: Session) -> TestClient:
    """FastAPI TestClient wired to the isolated per-test database session."""

    def _override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def make_auth_headers(user: User) -> dict[str, str]:
    """Build Authorization Bearer headers for a given User."""
    token = create_access_token(subject=str(user.id))
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def seed_tenants(db_session: Session) -> dict[str, Any]:
    """Seed two isolated gyms (Gym A and Gym B) with admins, trainers, and members."""
    gym_a = Gym(name="Jovix Alpha Gym", contact_email="alpha@jovix.test", is_active=True)
    gym_b = Gym(name="Jovix Beta Gym", contact_email="beta@jovix.test", is_active=True)
    db_session.add_all([gym_a, gym_b])
    db_session.flush()

    pw_hash = get_password_hash("Password123!")

    super_admin = User(
        email="super@jovix.test",
        hashed_password=pw_hash,
        full_name="Super Admin",
        role=UserRole.SUPER_ADMIN.value,
        gym_id=None,
        is_active=True,
    )
    admin_a = User(
        email="admin.a@jovix.test",
        hashed_password=pw_hash,
        full_name="Admin Alpha",
        role=UserRole.GYM_ADMIN.value,
        gym_id=gym_a.id,
        is_active=True,
    )
    trainer_user_a = User(
        email="trainer.a@jovix.test",
        hashed_password=pw_hash,
        full_name="Trainer Alpha",
        role=UserRole.TRAINER.value,
        gym_id=gym_a.id,
        is_active=True,
    )
    customer_user_a = User(
        email="customer.a@jovix.test",
        hashed_password=pw_hash,
        full_name="Customer Alpha",
        role=UserRole.CUSTOMER.value,
        gym_id=gym_a.id,
        is_active=True,
    )
    customer_user_a2 = User(
        email="customer.a2@jovix.test",
        hashed_password=pw_hash,
        full_name="Customer Alpha Two",
        role=UserRole.CUSTOMER.value,
        gym_id=gym_a.id,
        is_active=True,
    )

    admin_b = User(
        email="admin.b@jovix.test",
        hashed_password=pw_hash,
        full_name="Admin Beta",
        role=UserRole.GYM_ADMIN.value,
        gym_id=gym_b.id,
        is_active=True,
    )
    trainer_user_b = User(
        email="trainer.b@jovix.test",
        hashed_password=pw_hash,
        full_name="Trainer Beta",
        role=UserRole.TRAINER.value,
        gym_id=gym_b.id,
        is_active=True,
    )
    customer_user_b = User(
        email="customer.b@jovix.test",
        hashed_password=pw_hash,
        full_name="Customer Beta",
        role=UserRole.CUSTOMER.value,
        gym_id=gym_b.id,
        is_active=True,
    )

    db_session.add_all(
        [
            super_admin,
            admin_a,
            trainer_user_a,
            customer_user_a,
            customer_user_a2,
            admin_b,
            trainer_user_b,
            customer_user_b,
        ]
    )
    db_session.flush()

    now = datetime.now(timezone.utc)
    trainer_a = Trainer(
        gym_id=gym_a.id,
        user_id=trainer_user_a.id,
        specialization="Strength",
        experience_years=5,
        is_active=True,
    )
    trainer_b = Trainer(
        gym_id=gym_b.id,
        user_id=trainer_user_b.id,
        specialization="Cardio",
        experience_years=3,
        is_active=True,
    )
    member_a = Member(
        gym_id=gym_a.id,
        user_id=customer_user_a.id,
        membership_plan="Basic",
        membership_start=now - timedelta(days=1),
        membership_end=now + timedelta(days=30),
        is_active=True,
    )
    member_b = Member(
        gym_id=gym_b.id,
        user_id=customer_user_b.id,
        membership_plan="Pro",
        membership_start=now - timedelta(days=1),
        membership_end=now + timedelta(days=30),
        is_active=True,
    )
    db_session.add_all([trainer_a, trainer_b, member_a, member_b])
    db_session.commit()

    return {
        "gym_a": gym_a,
        "gym_b": gym_b,
        "super_admin": super_admin,
        "admin_a": admin_a,
        "trainer_user_a": trainer_user_a,
        "trainer_a": trainer_a,
        "customer_user_a": customer_user_a,
        "member_a": member_a,
        "customer_user_a2": customer_user_a2,
        "admin_b": admin_b,
        "trainer_user_b": trainer_user_b,
        "trainer_b": trainer_b,
        "customer_user_b": customer_user_b,
        "member_b": member_b,
    }
