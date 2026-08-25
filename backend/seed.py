from database import SessionLocal, engine
import models, auth
from datetime import datetime

def seed():
    models.Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    
    # 检查是否已初始化
    try:
        if db.query(models.User).filter(models.User.phone == "13800138000").first():
            print("Database already seeded.")
            return
    except Exception as e:
        print(f"Error checking seed: {e}")
        # 如果表不存在，create_all 会创建它们
        pass

    print("Seeding database...")

    # 用户数据
    admin_user = models.User(
        phone="13800138000",
        full_name="系统管理员 (Antigravity)",
        password_hash=auth.get_password_hash("admin123"),
        role=models.UserRole.ADMIN
    )
    operator_user = models.User(
        phone="13800138001",
        full_name="业务员 (周工)",
        password_hash=auth.get_password_hash("operator123"),
        role=models.UserRole.OPERATOR
    )
    test_client = models.User(
        phone="13900139000",
        full_name="王小明",
        password_hash=auth.get_password_hash("test123"),
        role=models.UserRole.CLIENT
    )
    db.add_all([admin_user, operator_user, test_client])
    db.flush()

    # 产品数据
    p1 = models.Product(
        name="机动车交通事故责任强制保险 (交强险)",
        description="国家强制缴纳，主要保障交通事故中第三方的人身及财产损失。",
        base_price=950.0,
        is_required=True,
        status="ONLINE"
    )
    p2 = models.Product(
        name="机动车损失保险",
        description="核心商业险种。车坏了赔车，保费按车辆价值、车龄及出险记录精算。",
        base_price=1200.0,
        is_required=False,
        status="ONLINE"
    )
    p3 = models.Product(
        name="第三者责任保险 (300万)",
        description="高额三者保障。应对重大交通事故中对第三方的巨额赔偿风险。",
        base_price=650.0,
        is_required=False,
        status="ONLINE"
    )
    p4 = models.Product(
        name="车身划痕损失险",
        description="极速理赔。保障无明显碰撞痕迹的车身油漆外观损伤。",
        base_price=200.0,
        is_required=False,
        status="ONLINE"
    )
    db.add_all([p1, p2, p3, p4])
    
    # 模拟一些业务数据
    v1 = models.Vehicle(plate_number="粤B·AI999", model_name="Tesla Model 3", owner_name="王小明")
    db.add(v1)
    db.flush()
    
    pol1 = models.Policy(
        user_id=test_client.id,
        vehicle_id=v1.id,
        premium=2800.0,
        total_premium=3500.0,
        status=models.PolicyStatus.ACTIVE
    )
    db.add(pol1)
    db.flush()
    
    cl1 = models.Claim(
        policy_id=pol1.id,
        description="倒车时不慎撞到消防栓，前保险杠轻微变形及受损。",
        amount_requested=1200.0,
        incident_date=datetime(2026, 2, 25, 14, 30),
        status=models.ClaimStatus.SUBMITTED
    )
    db.add(cl1)

    db.commit()
    db.close()
    print("Seed completed successfully.")

if __name__ == "__main__":
    seed()
