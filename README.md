# Vehicle Insurance Management System

车险业务管理系统，包含前台用户端（报价、投保、保单、理赔）和后台管理端（客户、产品、保单、理赔审核、统计）。

## How to Run

1. 在项目根目录执行：

```bash
docker compose up --build
```

2. 首次构建后，等待前后端容器启动完成（约 1-2 分钟）。
3. 打开下方 `Services` 中的地址进行访问。

## Services

- Frontend（用户前台）: `http://localhost:31300`
- Admin Login（管理后台登录）: `http://localhost:31300/admin/login`
- Backend API Docs: `http://localhost:61300/docs`
- PostgreSQL: `localhost:5432`（user/password 默认见 `docker-compose.yml`）

### Default Test Accounts

- 管理员：`13800138000 / admin123`
- 操作员：`13800138001 / operator123`
- 普通用户：`13900139000 / test123`

## Verification

1. 前台核心流程  
   打开 `http://localhost:31300` -> 输入车牌进入报价 -> 填写车辆信息与车主信息 -> 选择险种并试算 -> 进入收银台支付 -> 在保单中心可看到新保单。
2. 车牌输入法兼容  
   在首页与报价页车牌输入框使用中文输入法输入，确认不会出现输入中断/错位。
3. 后台客户管理  
   使用管理员账号登录后台 -> 客户管理 -> 手录新客户 -> 点击“立即创建”成功。
4. 后台产品管理  
   后台产品与费率配置页 -> 新增险种产品 -> 列表可见新产品，可切换状态。
5. 登录与认证  
   新注册用户可登录前台；管理员/操作员仅可进入后台接口，未登录访问受保护接口返回 401。

## Tech Stack

- Frontend: Next.js 14 + React 18 + TailwindCSS + Framer Motion
- Backend: FastAPI + SQLAlchemy
- Database: PostgreSQL 15
- Infra: Docker Compose
