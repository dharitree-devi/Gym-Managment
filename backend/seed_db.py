#!/usr/bin/env python
"""Seed the database with initial demo data matching frontend demo accounts."""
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
        # Clear existing data
        print("Clearing existing data...")
        from app.models.attendance import AttendanceRecord
        from app.models.payment import Payment
        from app.models.notification import Notification
        from app.models.fitness import WorkoutPlan, DietPlan, WorkoutExercise, DietMeal
        from app.models.token_blocklist import TokenBlocklist
        
        db.query(AttendanceRecord).delete()
        db.query(Payment).delete()
        db.query(Notification).delete()
        db.query(Member).delete()
        db.query(TrainerAssignment).delete()
        db.query(Membership).delete()
        db.query(MembershipPlan).delete()
        db.query(Trainer).delete()
        db.query(WorkoutExercise).delete()
        db.query(WorkoutPlan).delete()
        db.query(DietMeal).delete()
        db.query(DietPlan).delete()
        db.query(TokenBlocklist).delete()
        db.query(User).delete()
        db.query(Gym).delete()
        db.commit()
        print("Existing data cleared.")
        
        print("Creating gyms...")
        gym1 = Gym(
            name="Fitness Pro Gym",
            address="123 Saheed Nagar, Bhubaneswar, Odisha",
            contact_email="admin@gympro.com",
            contact_phone="+91 674 254 8890",
            is_active=True,
        )
        gym2 = Gym(
            name="Iron House Gym",
            address="45 Link Road, Cuttack, Odisha",
            contact_email="owner@ironhouse.com",
            contact_phone="+91 671 231 4450",
            is_active=True,
        )
        gym3 = Gym(
            name="Muscle Hub Studio",
            address="88 Grand Road, Puri, Odisha",
            contact_email="owner@musclehub.com",
            contact_phone="+91 675 222 1900",
            is_active=False,
        )
        db.add_all([gym1, gym2, gym3])
        db.flush()
        
        print("Creating users...")
        pw_hash = get_password_hash("SuperAdmin123!")
        gym_admin_pw = get_password_hash("GymAdmin123!")
        
        # Super Admin
        super_admin = User(
            email="superadmin@jovixgym.com",
            hashed_password=pw_hash,
            full_name="Platform Super Admin",
            role=UserRole.SUPER_ADMIN.value,
            gym_id=None,
            phone="+91 98765 00001",
            is_active=True,
        )
        
        # Gym Admin for Fitness Pro Gym
        gym_admin1 = User(
            email="admin@gympro.com",
            hashed_password=gym_admin_pw,
            full_name="Vikram Patel",
            role=UserRole.GYM_ADMIN.value,
            gym_id=gym1.id,
            phone="+91 98765 11101",
            is_active=True,
        )
        
        # Gym Admin for Iron House Gym
        gym_admin2 = User(
            email="owner@ironhouse.com",
            hashed_password=gym_admin_pw,
            full_name="Rohan Das",
            role=UserRole.GYM_ADMIN.value,
            gym_id=gym2.id,
            phone="+91 98765 22201",
            is_active=True,
        )
        
        # Trainers for Gym 1
        trainer_user1 = User(
            email="trainer@gympro.com",
            hashed_password=gym_admin_pw,
            full_name="Coach Arjun Mehta",
            role=UserRole.TRAINER.value,
            gym_id=gym1.id,
            phone="+91 98765 33301",
            is_active=True,
        )
        
        trainer_user2 = User(
            email="sneha@gympro.com",
            hashed_password=gym_admin_pw,
            full_name="Coach Sneha Verma",
            role=UserRole.TRAINER.value,
            gym_id=gym1.id,
            phone="+91 98765 33302",
            is_active=True,
        )
        
        # Trainer for Gym 2
        trainer_user3 = User(
            email="kabir@ironhouse.com",
            hashed_password=gym_admin_pw,
            full_name="Coach Kabir Roy",
            role=UserRole.TRAINER.value,
            gym_id=gym2.id,
            phone="+91 98765 33399",
            is_active=True,
        )
        
        # Members for Gym 1
        member_user1 = User(
            email="member@gympro.com",
            hashed_password=gym_admin_pw,
            full_name="Rahul Sharma",
            role=UserRole.CUSTOMER.value,
            gym_id=gym1.id,
            phone="+91 98765 44401",
            is_active=True,
        )
        
        member_user2 = User(
            email="priya@gympro.com",
            hashed_password=gym_admin_pw,
            full_name="Priya Singh",
            role=UserRole.CUSTOMER.value,
            gym_id=gym1.id,
            phone="+91 98765 44402",
            is_active=True,
        )
        
        member_user3 = User(
            email="amit@gympro.com",
            hashed_password=gym_admin_pw,
            full_name="Amit Kumar",
            role=UserRole.CUSTOMER.value,
            gym_id=gym1.id,
            phone="+91 98765 44403",
            is_active=True,
        )
        
        member_user4 = User(
            email="neha@gympro.com",
            hashed_password=gym_admin_pw,
            full_name="Neha Mishra",
            role=UserRole.CUSTOMER.value,
            gym_id=gym1.id,
            phone="+91 98765 44404",
            is_active=True,
        )
        
        # Member for Gym 2
        member_user5 = User(
            email="deepak@ironhouse.com",
            hashed_password=gym_admin_pw,
            full_name="Deepak Sen",
            role=UserRole.CUSTOMER.value,
            gym_id=gym2.id,
            phone="+91 98765 55501",
            is_active=True,
        )
        
        db.add_all([
            super_admin, gym_admin1, gym_admin2,
            trainer_user1, trainer_user2, trainer_user3,
            member_user1, member_user2, member_user3, member_user4, member_user5
        ])
        db.flush()
        
        print("Creating trainers...")
        trainer1 = Trainer(
            gym_id=gym1.id,
            user_id=trainer_user1.id,
            specialization="Strength & Hypertrophy",
            experience_years=6,
            is_active=True,
        )
        trainer2 = Trainer(
            gym_id=gym1.id,
            user_id=trainer_user2.id,
            specialization="HIIT & Functional Conditioning",
            experience_years=4,
            is_active=True,
        )
        trainer3 = Trainer(
            gym_id=gym2.id,
            user_id=trainer_user3.id,
            specialization="Powerlifting",
            experience_years=8,
            is_active=True,
        )
        db.add_all([trainer1, trainer2, trainer3])
        db.flush()
        
        print("Creating membership plans...")
        plan1 = MembershipPlan(
            gym_id=gym1.id,
            name="Basic Monthly Tier",
            description="Gym Floor Access, Locker Facility, QR Check-in Access",
            price=Decimal("1499.00"),
            duration_days=30,
            is_active=True,
        )
        plan2 = MembershipPlan(
            gym_id=gym1.id,
            name="Standard Fitness Tier",
            description="Full Gym Floor Access, Group Fitness Classes, Diet Plan Guidance",
            price=Decimal("3999.00"),
            duration_days=90,
            is_active=True,
        )
        plan3 = MembershipPlan(
            gym_id=gym1.id,
            name="VIP Premium Tier",
            description="All Standard Features, 1-on-1 Dedicated Trainer, Progress Analytics & Sauna",
            price=Decimal("12999.00"),
            duration_days=365,
            is_active=True,
        )
        plan4 = MembershipPlan(
            gym_id=gym2.id,
            name="Iron Basic Pass",
            description="Powerlifting Floor, Locker Access",
            price=Decimal("1799.00"),
            duration_days=30,
            is_active=True,
        )
        db.add_all([plan1, plan2, plan3, plan4])
        db.flush()
        
        print("Creating members...")
        now = datetime.now(timezone.utc)
        member1 = Member(
            gym_id=gym1.id,
            user_id=member_user1.id,
            membership_plan="VIP Premium Tier",
            membership_start=now - timedelta(days=30),
            membership_end=now + timedelta(days=335),
            is_active=True,
        )
        member2 = Member(
            gym_id=gym1.id,
            user_id=member_user2.id,
            membership_plan="Standard Fitness Tier",
            membership_start=now - timedelta(days=60),
            membership_end=now + timedelta(days=30),
            is_active=True,
        )
        member3 = Member(
            gym_id=gym1.id,
            user_id=member_user3.id,
            membership_plan="Basic Monthly Tier",
            membership_start=now - timedelta(days=10),
            membership_end=now + timedelta(days=20),
            is_active=True,
        )
        member4 = Member(
            gym_id=gym1.id,
            user_id=member_user4.id,
            membership_plan="Standard Fitness Tier",
            membership_start=now - timedelta(days=120),
            membership_end=now - timedelta(days=30),
            is_active=False,
        )
        member5 = Member(
            gym_id=gym2.id,
            user_id=member_user5.id,
            membership_plan="VIP Premium Tier",
            membership_start=now - timedelta(days=60),
            membership_end=now + timedelta(days=305),
            is_active=True,
        )
        db.add_all([member1, member2, member3, member4, member5])
        db.flush()
        
        print("Creating memberships...")
        membership1 = Membership(
            gym_id=gym1.id,
            member_id=member1.id,
            plan_id=plan3.id,
            status=MembershipStatus.ACTIVE.value,
            price_snapshot=Decimal("12999.00"),
            start_at=now - timedelta(days=30),
            end_at=now + timedelta(days=335),
        )
        membership2 = Membership(
            gym_id=gym1.id,
            member_id=member2.id,
            plan_id=plan2.id,
            status=MembershipStatus.ACTIVE.value,
            price_snapshot=Decimal("3999.00"),
            start_at=now - timedelta(days=60),
            end_at=now + timedelta(days=30),
        )
        membership3 = Membership(
            gym_id=gym1.id,
            member_id=member3.id,
            plan_id=plan1.id,
            status=MembershipStatus.ACTIVE.value,
            price_snapshot=Decimal("1499.00"),
            start_at=now - timedelta(days=10),
            end_at=now + timedelta(days=20),
        )
        membership4 = Membership(
            gym_id=gym1.id,
            member_id=member4.id,
            plan_id=plan2.id,
            status=MembershipStatus.EXPIRED.value,
            price_snapshot=Decimal("3999.00"),
            start_at=now - timedelta(days=120),
            end_at=now - timedelta(days=30),
        )
        membership5 = Membership(
            gym_id=gym2.id,
            member_id=member5.id,
            plan_id=plan4.id,
            status=MembershipStatus.ACTIVE.value,
            price_snapshot=Decimal("1799.00"),
            start_at=now - timedelta(days=60),
            end_at=now + timedelta(days=305),
        )
        db.add_all([membership1, membership2, membership3, membership4, membership5])
        db.flush()
        
        print("Creating trainer assignments...")
        ta1 = TrainerAssignment(
            gym_id=gym1.id,
            trainer_id=trainer1.id,
            member_id=member1.id,
            is_active=True,
        )
        ta2 = TrainerAssignment(
            gym_id=gym1.id,
            trainer_id=trainer2.id,
            member_id=member2.id,
            is_active=True,
        )
        ta3 = TrainerAssignment(
            gym_id=gym2.id,
            trainer_id=trainer3.id,
            member_id=member5.id,
            is_active=True,
        )
        db.add_all([ta1, ta2, ta3])
        
        db.commit()
        print("Database seeded successfully!")
        print("\nDemo Accounts:")
        print("  Super Admin: superadmin@jovixgym.com / SuperAdmin123!")
        print("  Gym Admin 1: admin@gympro.com / GymAdmin123!")
        print("  Gym Admin 2: owner@ironhouse.com / GymAdmin123!")
        print("  Trainer 1: trainer@gympro.com / GymAdmin123!")
        print("  Trainer 2: sneha@gympro.com / GymAdmin123!")
        print("  Trainer 3: kabir@ironhouse.com / GymAdmin123!")
        print("  Member 1: member@gympro.com / GymAdmin123!")
        print("  Member 2: priya@gympro.com / GymAdmin123!")
        print("  Member 3: amit@gympro.com / GymAdmin123!")
        print("  Member 4: neha@gympro.com / GymAdmin123!")
        print("  Member 5: deepak@ironhouse.com / GymAdmin123!")
        
    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()