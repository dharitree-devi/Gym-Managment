# 🏋️‍♂️ JOVIX — GYM MANAGEMENT SYSTEM
## Multi-Tenant Fitness SaaS Platform (React + FastAPI + PostgreSQL)

Welcome to the repository of the **Jovix Gym Management System**. This project is built by a 4-member development team following strict multi-tenant architecture, role-based access control (RBAC), and modern fitness SaaS design standards.

---

## 👥 TEAM MEMBERS & RESPONSIBILITIES

1. **Saikh Mamun Rasid** — Backend Lead
   - FastAPI project architecture, PostgreSQL connection, SQLAlchemy 2.x, Alembic migrations.
   - Gym & User models, JWT Authentication & Refresh tokens, RBAC & Tenant isolation middleware.
   - Super Admin APIs, Gym Admin APIs, Logo storage adapter.

2. **Junaid Akhtar** — Frontend Lead (You)
   - React + Vite setup, Tailwind CSS configuration with Jovix UI theme tokens.
   - Shared design system & reusable components (Buttons, inputs, tables, modals, cards, navbar, sidebar).
   - Authentication screens, Role-based routing, Super Admin & Gym Admin dashboards.
   - Gym creation interface & logo upload/preview functionality.

3. **Dharitrii** — Frontend Developer
   - Trainer & Customer dashboards.
   - Workout & diet plan viewing/management interfaces, progress tracking UI.
   - Browser-based QR attendance scanner & attendance/payment history views.

4. **Ashish** — Backend Developer + QA
   - Membership plans & membership lifecycle management.
   - Manual (cash/UPI) & online payment integrations with idempotent webhook verification.
   - QR token generation & backend verification.
   - Workout plans, diet plans, progress tracking, in-app & email notification systems, backend test suite.

---

## 🛠️ PROJECT STACK & ARCHITECTURE

- **Frontend:** React + Vite, Tailwind CSS, React Router, Axios.
- **Backend:** Python + FastAPI, SQLAlchemy 2.x, Alembic.
- **Database:** PostgreSQL.
- **Security:** JWT Access & Refresh tokens, Password hashing (bcrypt), RBAC, Multi-tenant data isolation.
- **UI Theme:**
  - Primary Navy: `#14263D`
  - Action Blue: `#2563EB`
  - Fitness Teal: `#0F766E`
  - Background: `#F8FAFC`
  - Cards: `#FFFFFF` (12px radius)
  - Interactive: 8px radius

---

## ⚙️ ENVIRONMENT VARIABLES SETUP

### 1. Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env` and configure:
```env
DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5432/gym_management
SECRET_KEY=your-secure-secret-key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7
PROJECT_NAME=Gym Management System
API_V1_STR=/api/v1
BACKEND_CORS_ORIGINS=http://localhost:3000
```

### 2. Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env` and configure:
```env
VITE_API_BASE_URL=/api/v1
VITE_APP_ENV=development
```
The Vite development server proxies `/api` to `http://localhost:8000`. For production, either set `VITE_API_BASE_URL` to the deployed backend URL ending in `/api/v1` at build time, or configure the frontend host to reverse-proxy `/api` to the backend. The Vite proxy only runs in development; do not use `localhost` as the API host in a production build.

---

## 🚀 HOW TO RUN THE PROJECT LOCALLY

### Backend Setup:
```bash
cd backend
python -m venv venv
# On Windows:
venv\Scripts\activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```
*API Docs available at: `http://localhost:8000/api/v1/docs`*

### Frontend Setup:
```bash
cd frontend
npm install
npm run dev
```
*Frontend running at: `http://localhost:3000`*

---

## 🌿 GITHUB & BRANCHING STRATEGY

- **`main`**: Production-ready code only (**Never push directly here!**).
- **`develop`**: Central integration branch.
- **`feature/*`**: Individual developer feature branches (e.g., `feature/frontend-core`, `feature/frontend-admin`, `feature/backend-auth`).
- All merges into `develop` must be done via Pull Requests after thorough testing.

