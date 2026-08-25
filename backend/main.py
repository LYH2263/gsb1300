from fastapi import FastAPI, Depends, HTTPException, status, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
import datetime
from typing import List, Optional
import time
import logging

import models, schemas, auth, database
from database import get_db, engine

# 初始化数据库表
models.Base.metadata.create_all(bind=engine)

# 配置日志
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Vehicle Insurance API")

MANDATORY_FEE = 1120.0
SYSTEM_ADMIN_PHONE = "13800138000"
THIRD_PARTY_MULTIPLIER = {
    "100万": 1.0,
    "200万": 1.6,
    "500万": 2.5,
    "1000万": 4.2,
}

def is_third_party_product(name: str) -> bool:
    return "三者" in name or "第三者" in name

@app.middleware("http")
async def log_requests(request, call_next):
    start_time = time.time()
    try:
        response = await call_next(request)
        process_time = (time.time() - start_time) * 1000
        formatted_process_time = "{0:.2f}ms".format(process_time)
        logger.info(f"REQUEST: {request.method} {request.url.path} - STATUS: {response.status_code} - TIME: {formatted_process_time}")
        return response
    except Exception as e:
        logger.error(f"ERROR: {request.method} {request.url.path} - {str(e)}")
        raise e

# 配置 CORS (Move after middleware for OUTER execution)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

# --- Auth Endpoints ---

@app.post("/login", response_model=schemas.Token)
def login(user_data: schemas.UserLogin, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.phone == user_data.phone).first()
    if not user or not auth.verify_password(user_data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="手机号或密码错误")
    
    access_token = auth.create_access_token(data={"sub": str(user.id)})
    return {"access_token": access_token, "token_type": "bearer", "user": user}

@app.post("/admin/login", response_model=schemas.Token)
def admin_login(user_data: schemas.AdminLogin, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.phone == user_data.phone).first()
    if not user or user.role not in [models.UserRole.ADMIN, models.UserRole.OPERATOR]:
        raise HTTPException(status_code=401, detail="管理员权限不足或账号错误")
    
    if not auth.verify_password(user_data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="密码错误")
    
    access_token = auth.create_access_token(data={"sub": str(user.id)})
    return {"access_token": access_token, "token_type": "bearer", "user": user}

@app.post("/register", response_model=schemas.Token)
def register(user_data: schemas.UserCreate, db: Session = Depends(get_db)):
    # 模拟验证码校验
    if user_data.code != "1234":
        raise HTTPException(status_code=400, detail="验证码错误")
        
    db_user = db.query(models.User).filter(models.User.phone == user_data.phone).first()
    if db_user:
        raise HTTPException(status_code=400, detail="该手机号已注册")
    
    new_user = models.User(
        phone=user_data.phone,
        full_name=user_data.full_name,
        password_hash=auth.get_password_hash(user_data.password),
        role=models.UserRole.CLIENT
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    access_token = auth.create_access_token(data={"sub": str(new_user.id)})
    return {"access_token": access_token, "token_type": "bearer", "user": new_user}

@app.get("/admin/users", response_model=schemas.UserList)
def get_admin_users(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), current_admin = Depends(auth.get_current_admin_user)):
    query = db.query(models.User)
    total = query.count()
    items = query.offset(skip).limit(limit).all()
    return {"items": items, "total": total}

@app.post("/admin/users", response_model=schemas.User)
def create_admin_user(user_data: schemas.UserCreate, db: Session = Depends(get_db), current_admin = Depends(auth.get_current_admin_user)):
    db_user = db.query(models.User).filter(models.User.phone == user_data.phone).first()
    if db_user:
        raise HTTPException(status_code=400, detail="该手机号已注册")
    
    new_user = models.User(
        phone=user_data.phone,
        full_name=user_data.full_name,
        id_card=user_data.id_card,
        password_hash=auth.get_password_hash(user_data.password),
        role=models.UserRole.CLIENT # 默认为客户
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@app.put("/admin/users/{id}", response_model=schemas.User)
def update_admin_user(id: int, user_data: schemas.UserUpdate, db: Session = Depends(get_db), current_admin = Depends(auth.get_current_admin_user)):
    db_user = db.query(models.User).filter(models.User.id == id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="用户不存在")
    
    for key, value in user_data.dict(exclude_unset=True).items():
        if key == "password":
            db_user.password_hash = auth.get_password_hash(value)
        else:
            setattr(db_user, key, value)
    
    db.commit()
    db.refresh(db_user)
    return db_user

@app.delete("/admin/users/{id}")
def delete_admin_user(id: int, db: Session = Depends(get_db), current_admin = Depends(auth.get_current_admin_user)):
    db_user = db.query(models.User).filter(models.User.id == id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="用户不存在")

    # 系统内置管理员账号禁止删除，避免后台失控
    if db_user.role == models.UserRole.ADMIN and db_user.phone == SYSTEM_ADMIN_PHONE:
        raise HTTPException(status_code=403, detail="系统管理员账号不能删除")

    db.delete(db_user)
    db.commit()
    return {"status": "ok"}

@app.post("/send-code")
def send_code(phone: str):
    logger.info(f"Sending verification code to {phone}")
    return {"message": "验证码已发送 (演示环境请使用 1234)"}

# --- Product Endpoints ---

@app.get("/products", response_model=schemas.ProductList)
def get_products(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    query = db.query(models.Product)
    total = query.count()
    items = query.offset(skip).limit(limit).all()
    return {"items": items, "total": total}

@app.post("/admin/products", response_model=schemas.Product)
def create_product(product: schemas.ProductCreate, db: Session = Depends(get_db), current_admin = Depends(auth.get_current_admin_user)):
    db_product = models.Product(**product.dict())
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    return db_product

@app.put("/admin/products/{product_id}", response_model=schemas.Product)
def update_product(product_id: int, product: schemas.ProductUpdate, db: Session = Depends(get_db), current_admin = Depends(auth.get_current_admin_user)):
    db_product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="产品不存在")
    
    for key, value in product.dict(exclude_unset=True).items():
        setattr(db_product, key, value)
    
    db.commit()
    db.refresh(db_product)
    return db_product

@app.patch("/admin/products/{id}/status")
def patch_product_status(id: int, status: str, db: Session = Depends(get_db), current_admin = Depends(auth.get_current_admin_user)):
    db_product = db.query(models.Product).filter(models.Product.id == id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="产品不存在")
    db_product.status = status
    db.commit()
    return {"status": "ok"}

@app.delete("/admin/products/{id}")
def delete_product(id: int, db: Session = Depends(get_db), current_admin = Depends(auth.get_current_admin_user)):
    db_product = db.query(models.Product).filter(models.Product.id == id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="产品不存在")
    db.delete(db_product)
    db.commit()
    return {"status": "deleted"}

@app.post("/calculate-quote", response_model=schemas.QuoteResponse)
def calculate_quote(payload: schemas.QuoteRequest, db: Session = Depends(get_db)):
    # 去重并过滤非法 product_id
    selected_ids = list({int(pid) for pid in payload.product_ids if isinstance(pid, int) and pid > 0})

    selected_products = []
    if selected_ids:
        selected_products = db.query(models.Product).filter(
            models.Product.id.in_(selected_ids),
            models.Product.status == "ONLINE"
        ).all()

    # 交强险等必选险种兜底
    required_products = db.query(models.Product).filter(
        models.Product.is_required == True,
        models.Product.status == "ONLINE"
    ).all()

    product_map = {p.id: p for p in selected_products}
    for p in required_products:
        product_map[p.id] = p

    if not product_map:
        raise HTTPException(status_code=400, detail="当前暂无可报价险种")

    premium = 0.0
    coverage_amounts = payload.coverage_amounts or {}

    for product in product_map.values():
        price = product.base_price
        if is_third_party_product(product.name):
            coverage = coverage_amounts.get(str(product.id))
            if coverage is None:
                coverage = coverage_amounts.get(product.id)
            multiplier = THIRD_PARTY_MULTIPLIER.get(str(coverage), 1.0)
            price = price * multiplier
        premium += price

    # 简单车龄系数：车龄越大风险越高，最高上浮 30%
    years_of_use = max(payload.vehicle_info.years_of_use or 1, 0)
    if years_of_use > 1:
        risk_factor = min(1 + (years_of_use - 1) * 0.015, 1.30)
        premium = premium * risk_factor

    premium = round(premium, 2)
    estimated_premium = round(premium + MANDATORY_FEE, 2)
    return {
        "estimated_premium": estimated_premium,
        "premium": premium,
        "mandatory_fee": MANDATORY_FEE
    }

# --- Policy Endpoints ---

@app.get("/policies", response_model=schemas.PolicyList)
def get_policies(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), current_user = Depends(auth.get_current_user)):
    query = db.query(models.Policy)
    # 如果不是管理员，只能看自己的
    if current_user.role == models.UserRole.CLIENT:
        query = query.filter(models.Policy.user_id == current_user.id)
    
    total = query.count()
    items = query.offset(skip).limit(limit).all()
    return {"items": items, "total": total}

@app.get("/admin/policies", response_model=schemas.PolicyList)
def get_all_policies(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), current_admin = Depends(auth.get_current_admin_user)):
    query = db.query(models.Policy)
    total = query.count()
    items = query.offset(skip).limit(limit).all()
    return {"items": items, "total": total}

@app.post("/policies", response_model=schemas.Policy)
def create_policy(policy: schemas.PolicyCreate, db: Session = Depends(get_db), current_user = Depends(auth.get_current_user)):
    try:
        # 查找或创建车辆
        vehicle = db.query(models.Vehicle).filter(models.Vehicle.plate_number == policy.vehicle.plate_number).first()
        if not vehicle:
            vehicle = models.Vehicle(**policy.vehicle.dict())
            db.add(vehicle)
            db.flush()
        
        db_policy = models.Policy(
            user_id=current_user.id,
            vehicle_id=vehicle.id,
            premium=policy.premium,
            total_premium=policy.total_premium,
            status=models.PolicyStatus.PENDING
        )
        db.add(db_policy)
        db.commit()
        db.refresh(db_policy)
        return db_policy
    except IntegrityError as e:
        db.rollback()
        logger.warning(f"create_policy integrity error: {str(e)}")
        raise HTTPException(status_code=400, detail="保单创建失败：数据重复或格式不正确")
    except SQLAlchemyError as e:
        db.rollback()
        logger.error(f"create_policy database error: {str(e)}")
        raise HTTPException(status_code=500, detail="保单创建失败：数据库异常")

@app.patch("/admin/policies/{id}/status")
def patch_policy_status(id: int, status: models.PolicyStatus, db: Session = Depends(get_db), current_admin = Depends(auth.get_current_admin_user)):
    db_policy = db.query(models.Policy).filter(models.Policy.id == id).first()
    if not db_policy:
        raise HTTPException(status_code=404, detail="保单不存在")
    db_policy.status = status
    db.commit()
    return {"status": "ok"}

# --- Claim Endpoints ---

@app.get("/claims", response_model=schemas.ClaimList)
def get_claims(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), current_user = Depends(auth.get_current_user)):
    query = db.query(models.Claim)
    if current_user.role == models.UserRole.CLIENT:
        query = query.join(models.Policy).filter(models.Policy.user_id == current_user.id)
    
    total = query.count()
    items = query.offset(skip).limit(limit).all()
    return {"items": items, "total": total}

# --- Admin Stats Endpoints ---

@app.get("/admin/stats", response_model=schemas.DashboardStats)
def get_dashboard_stats(db: Session = Depends(get_db), current_admin = Depends(auth.get_current_admin_user)):
    # 今日保单
    today = datetime.datetime.utcnow().date()
    today_policies = db.query(models.Policy).filter(func.date(models.Policy.created_at) == today).count()
    
    # 待审核理赔
    pending_claims = db.query(models.Claim).filter(models.Claim.status == models.ClaimStatus.SUBMITTED).count()
    
    # 全平台客户数
    active_customers = db.query(models.User).filter(models.User.role == models.UserRole.CLIENT).count()
    
    # 总收入
    total_revenue = db.query(func.sum(models.Policy.total_premium)).scalar() or 0.0
    
    return {
        "today_policies": today_policies,
        "pending_claims": pending_claims,
        "active_customers": active_customers,
        "total_revenue": total_revenue
    }

@app.get("/admin/stats/kpi", response_model=List[schemas.KPIStats])
def get_kpi_stats(db: Session = Depends(get_db), current_admin = Depends(auth.get_current_admin_user)):
    # 模拟数据以满足前端展示
    total_revenue = db.query(func.sum(models.Policy.total_premium)).scalar() or 0.0
    policy_count = db.query(models.Policy).count()
    claim_rate = (db.query(models.Claim).count() / policy_count * 100) if policy_count > 0 else 0.0
    avg_price = (total_revenue / policy_count) if policy_count > 0 else 0.0
    
    return [
        {"label": "本月保费收入", "val": f"¥{total_revenue:,.2f}", "trend": "+12.5%", "up": True},
        {"label": "新增投保数量", "val": str(policy_count), "trend": "+5.2%", "up": True},
        {"label": "结案理赔率", "val": f"{claim_rate:.1f}%", "trend": "-1.2%", "up": True},
        {"label": "平均客单价", "val": f"¥{avg_price:,.0f}", "trend": "+3.4%", "up": True}
    ]

@app.get("/admin/stats/trend", response_model=List[schemas.TrendData])
def get_trend_stats(db: Session = Depends(get_db), current_admin = Depends(auth.get_current_admin_user)):
    # 模拟最近 6 个月的趋势数据
    months = ["9月", "10月", "11月", "12月", "1月", "2月"]
    return [
        {"month": m, "revenue": 100000 + i * 20000, "claims": 20000 + i * 5000}
        for i, m in enumerate(months)
    ]

@app.post("/claims", response_model=schemas.Claim)
def create_claim(claim: schemas.ClaimCreate, db: Session = Depends(get_db), current_user = Depends(auth.get_current_user)):
    policy = db.query(models.Policy).filter(models.Policy.id == claim.policy_id).first()
    if not policy or policy.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="无权操作此保单")

    incident_dt = claim.incident_date
    if isinstance(incident_dt, datetime.date) and not isinstance(incident_dt, datetime.datetime):
        # 兼容前端 date 输入（YYYY-MM-DD）
        incident_dt = datetime.datetime.combine(incident_dt, datetime.time.min)
    if incident_dt is None:
        incident_dt = datetime.datetime.utcnow()
    
    db_claim = models.Claim(
        policy_id=claim.policy_id,
        description=claim.description,
        amount_requested=claim.amount_requested,
        incident_date=incident_dt,
        status=models.ClaimStatus.SUBMITTED
    )
    db.add(db_claim)
    db.commit()
    db.refresh(db_claim)
    return db_claim

@app.patch("/admin/claims/{id}")
def update_claim(
    id: int, 
    claim: Optional[schemas.ClaimUpdate] = None, 
    status: Optional[str] = Query(None),
    amount: Optional[float] = Query(None),
    db: Session = Depends(get_db), 
    current_admin = Depends(auth.get_current_admin_user)
):
    db_claim = db.query(models.Claim).filter(models.Claim.id == id).first()
    if not db_claim:
        raise HTTPException(status_code=404, detail="案件不存在")
    
    # 支持 JSON 或 Query Params
    if claim:
        db_claim.status = claim.status
        if claim.amount_approved is not None:
            db_claim.amount_approved = claim.amount_approved
    
    if status:
        db_claim.status = status
    if amount is not None:
        db_claim.amount_approved = amount
    
    db.commit()
    db.refresh(db_claim)
    return db_claim

@app.get("/admin/reports/export")
def export_reports(current_admin = Depends(auth.get_current_admin_user)):
    # 模拟导出接口
    return {"message": "Report generation started"}
