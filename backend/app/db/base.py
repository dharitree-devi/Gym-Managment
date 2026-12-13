from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    """SQLAlchemy 2.x declarative base.

    All ORM models (Gym, User, Membership, …) inherit from this class so that
    Alembic can autogenerate migrations from ``Base.metadata``.
    """
    pass