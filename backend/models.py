from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Boolean, Enum, JSON
from sqlalchemy.orm import relationship
from datetime import datetime, timedelta
import enum
from database import Base

class UserRole(str, enum.Enum):
    ADMIN = "ADMIN"
    OPERATOR = "OPERATOR"
    CLIENT = "CLIENT"

class PolicyStatus(str, enum.Enum):
    PENDING = "PENDING"
    WAITING_PAYMENT = "WAITING_PAYMENT"
    ACTIVE = "ACTIVE"
    REJECTED = "REJECTED"
    EXPIRED = "EXPIRED"
    CANCELLED = "CANCELLED"
    CORRECTION = "CORRECTION"

class ClaimStatus(str, enum.Enum):
    SUBMITTED = "SUBMITTED"
    PROCESSING = "PROCESSING"
    UNDER_REVIEW = "UNDER_REVIEW"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    phone = Column(String(20), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(100))
    id_card = Column(String(20), index=True)
    role = Column(Enum(UserRole), default=UserRole.CLIENT)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    policies = relationship("Policy", back_populates="user")

class Product(Base):
    __tablename__ = "products"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, index=True, nullable=False)
    description = Column(String(500))
    base_price = Column(Float, nullable=False)
    is_required = Column(Boolean, default=False)
    status = Column(String(20), default="ONLINE") # ONLINE, OFFLINE
    created_at = Column(DateTime, default=datetime.utcnow)

class Vehicle(Base):
    __tablename__ = "vehicles"
    id = Column(Integer, primary_key=True, index=True)
    plate_number = Column(String(20), unique=True, index=True, nullable=False)
    model_name = Column(String(100))
    owner_name = Column(String(100))
    created_at = Column(DateTime, default=datetime.utcnow)

class Policy(Base):
    __tablename__ = "policies"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    vehicle_id = Column(Integer, ForeignKey("vehicles.id"))
    premium = Column(Float)
    total_premium = Column(Float)
    status = Column(Enum(PolicyStatus), default=PolicyStatus.PENDING)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="policies")
    vehicle = relationship("Vehicle")
    claims = relationship("Claim", back_populates="policy")

    @property
    def policy_number(self):
        # 兼容历史数据：数据库未落字段时按 id 生成展示编号
        if self.id is None:
            return "TR00000000"
        return f"TR{self.id:08d}"

    @property
    def start_date(self):
        return self.created_at

    @property
    def end_date(self):
        if self.created_at is None:
            return None
        return self.created_at + timedelta(days=365)

class Claim(Base):
    __tablename__ = "claims"
    id = Column(Integer, primary_key=True, index=True)
    policy_id = Column(Integer, ForeignKey("policies.id"))
    description = Column(String(1000))
    amount_requested = Column(Float)
    amount_approved = Column(Float, default=0.0)
    status = Column(Enum(ClaimStatus), default=ClaimStatus.SUBMITTED)
    incident_date = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)

    policy = relationship("Policy", back_populates="claims")
