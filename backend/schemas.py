from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Any
from datetime import datetime, date
import models
from models import UserRole, PolicyStatus, ClaimStatus

# Auth Schams
class UserBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    phone: str
    full_name: Optional[str] = None
    id_card: Optional[str] = None

class UserCreate(UserBase):
    password: str
    code: Optional[str] = None

class User(UserBase):
    id: int
    role: UserRole
    is_active: bool
    created_at: datetime

class UserList(BaseModel):
    items: List[User]
    total: int

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    id_card: Optional[str] = None
    password: Optional[str] = None
    is_active: Optional[bool] = None

class UserLogin(BaseModel):
    phone: str
    password: str

class AdminLogin(BaseModel):
    phone: str
    password: str

class Token(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    access_token: str
    token_type: str
    user: User

# Product Schemas
class ProductBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str
    description: Optional[str] = None
    base_price: float
    is_required: bool = False

class ProductCreate(ProductBase):
    pass

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    base_price: Optional[float] = None
    is_required: Optional[bool] = None
    status: Optional[str] = None

class Product(ProductBase):
    model_config = ConfigDict(from_attributes=True, protected_namespaces=())
    id: int
    status: str
    created_at: datetime

class ProductList(BaseModel):
    items: List[Product]
    total: int

# Quote Schemas
class QuoteVehicleInfo(BaseModel):
    model_config = ConfigDict(protected_namespaces=())
    plate_number: str
    vin: Optional[str] = None
    engine_number: Optional[str] = None
    years_of_use: Optional[int] = 1
    model_name: Optional[str] = None

class QuoteOwnerInfo(BaseModel):
    name: str
    id_number: str
    phone: str

class QuoteRequest(BaseModel):
    vehicle_info: QuoteVehicleInfo
    owner_info: QuoteOwnerInfo
    product_ids: List[int]
    coverage_amounts: dict = Field(default_factory=dict)

class QuoteResponse(BaseModel):
    estimated_premium: float
    premium: float
    mandatory_fee: float = 1120.0

# Vehicle Schemas
class VehicleBase(BaseModel):
    model_config = ConfigDict(from_attributes=True, protected_namespaces=())
    plate_number: str
    model_name: Optional[str] = None
    owner_name: Optional[str] = None

class Vehicle(VehicleBase):
    id: int

# Policy Schemas
class PolicyCreate(BaseModel):
    vehicle: VehicleBase
    premium: float
    total_premium: float

class Policy(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    policy_number: str
    user_id: int
    vehicle_id: int
    premium: float
    total_premium: float
    status: PolicyStatus
    created_at: datetime
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    user: Optional[User] = None
    vehicle: Optional[Vehicle] = None

class PolicyList(BaseModel):
    items: List[Policy]
    total: int

# Claim Schemas
class ClaimCreate(BaseModel):
    policy_id: int
    description: str
    amount_requested: float
    incident_date: Optional[datetime | date] = None

class ClaimUpdate(BaseModel):
    status: ClaimStatus
    amount_approved: Optional[float] = None

class Claim(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    policy_id: int
    description: str
    amount_requested: float
    amount_approved: float
    status: ClaimStatus
    incident_date: datetime
    created_at: datetime
    policy: Optional[Policy] = None

class ClaimList(BaseModel):
    items: List[Claim]
    total: int

# Stats Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True, protected_namespaces=())
    today_policies: int
    pending_claims: int
    active_customers: int
    total_revenue: float

class KPIStats(BaseModel):
    label: str
    val: str
    trend: str
    up: bool

class TrendData(BaseModel):
    month: str
    revenue: float
    claims: float
