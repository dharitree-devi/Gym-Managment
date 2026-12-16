#!/usr/bin/env python
"""Seed the database with initial production data - Super Admin only."""
import sys
sys.path.insert(0, '.')

from decimal import Decimal
from app.core.config import settings
from app.core.security import get_password_hash
from app.db.base import Base
from app.db.session import engine, SessionLocal
from app.models.gym import Gym
from app.models.user import User, UserRole
from app.models.trainer import Trainer
from app.models.member import Member
from app.models.membership import MembershipPlan, Membership, MembershipStatus, TrainerAssignment
from datetime import datetime, timedelta, timezone

def seed_database():
    print("Creating tables...")
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        # Check if super admin already exists
        existing_super = db.query(User).filter(User.email == "superadmin@jovixgym.com").first()
        if existing_super:
            print("Super Admin already exists!")
            return
        
        print("Creating Super Admin...")
        pw_hash = get_password_hash("SuperAdmin123!")
        
        super_admin = User(
            email="superadmin@jovixgym.com",
            hashed_password=pw_hash,
            full_name="Platform Super Admin",
            role=UserRole.SUPER_ADMIN.value,
            gym_id=None,
            phone="+91 98765 00001",
            is_active=True,
        )
        
        db.add(super_admin)
        db.commit()
        print("Super Admin created successfully!")
        print("\nDefault Credentials:")
        print("  Super Admin: superadmin@jovixgym.com / SuperAdmin123!")
        print("\nUse Super Admin to create gyms and provision gym admins via the UI.")
        
    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()