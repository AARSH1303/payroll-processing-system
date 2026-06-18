# 💼 PayrollPro — Payroll Processing System

A full-stack **HR & Payroll Management System** built with a **React 18 TypeScript frontend**, a **Node.js Express API server**, and a **PostgreSQL** database — with a complete **C++ Drogon backend** also included.

---

## 📋 Table of Contents

1. [Features Overview](#features-overview)
2. [Architecture](#architecture)
3. [Tech Stack](#tech-stack)
4. [Project Structure](#project-structure)
5. [Prerequisites](#prerequisites)
6. [Setup Guide (VS Code)](#setup-guide-vs-code)
7. [API Reference](#api-reference)
8. [Business Logic](#business-logic)
9. [Demo Accounts](#demo-accounts)
10. [Database Schema](#database-schema)

---

## ✨ Features Overview

### 🔐 Authentication & Roles
- JWT-based authentication with 8-hour token expiry
- **3 roles**: `admin`, `hr`, `employee` — each with different access levels
- Remember me (token persisted in localStorage)
- Auto-logout on token expiry (401 interceptor)
- Role-based sidebar navigation (admin/HR see all; employee sees only Leaves)

### 📊 Dashboard
- **KPI Cards**: Total Employees, Monthly Payroll Cost, Average Net Salary, Pending Leaves
- **Bar Chart**: Department-wise salary distribution (Basic + HRA)
- **Pie Chart**: Employee type breakdown (Full-Time / Part-Time / Contract)
- **Line Chart**: Monthly payroll trend (last 6 months)
- **Recent Payroll Runs** table with status badges

### 👥 Employee Management
- Full CRUD (Create, Read, Update, soft-Delete / Terminate)
- **Auto-generated Employee Codes** (EMP001, EMP002 … auto-incremented)
- Search by name, code or email
- Filter by employee type (Full-Time / Part-Time / Contract)
- Paginated table (10 per page)
- **CSV Export** of all employees
- **CSV Import** via file upload (PapaParse)
- Type-specific salary fields:
  - Full-Time: Basic Salary + Bonus → HRA (40%), PF (12%), Tax slab auto-calculated
  - Part-Time: Hourly Rate (160 hrs/month assumed)
  - Contract: Contract Amount → TDS (10%) auto-deducted

### 👤 Employee Detail Page
- Profile card with avatar (initial-based)
- Type-aware salary breakdown (HRA, PF, TDS shown based on type)
- Leave balance summary
- Year-to-Date (YTD) earnings summary
- Full payslip history table

### 💰 Payroll Management
- **Run Payroll** 3-step wizard:
  1. Select Month & Year
  2. Preview warning (re-run confirmation)
  3. Confirm → triggers PostgreSQL stored procedure
- **Payslip Viewer**: Select employee + month + year → live payslip from DB
- Printable payslip via `react-to-print`
- **Payroll History** table with status (pending / processing / completed / failed)

### 🌴 Leave Management
- Submit leave request modal (type, from/to date, reason — Zod validated)
- Leave balance bars (Sick, Casual, Earned)
- Mini calendar heatmap showing approved leaves
- Leave request table with status
- HR can **Approve / Reject** pending requests

### 📅 Attendance
- Monthly color-coded attendance heatmap grid:
  - 🟢 Present · 🔴 Absent · 🟡 Half Day · ⬜ Weekend · 🟣 Holiday
- Stats strip: Present, Absent, Half Day, Working Days
- Employee selector + month/year navigation
- Daily hours summary table

### 📈 Reports
- **Department Cost Report** — bar chart + exportable table (CSV)
- **Employee YTD Report** — full-year salary summary export
- **Tax Deduction Report** — PF, income tax, TDS per full-time employee

### ⚙️ Settings
- **Salary Components** CRUD (add/remove earning & deduction components)
- **Department Management** (view/edit all departments)
- **Roles & Permissions** viewer (Admin / HR / Employee)

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                       BROWSER                           │
│  ┌────────────────────────────────────────────────┐     │
│  │       React 18 + TypeScript (Vite)             │     │
│  │       localhost:5173                           │     │
│  │                                                │     │
│  │  ┌──────────┐  ┌──────────┐  ┌─────────────┐  │     │
│  │  │  Zustand │  │  React   │  │ React Hook  │  │     │
│  │  │  (Auth + │  │  Query   │  │ Form + Zod  │  │     │
│  │  │  Theme)  │  │  Cache   │  │ Validation  │  │     │
│  │  └──────────┘  └──────────┘  └─────────────┘  │     │
│  │                    │                           │     │
│  │            Axios + JWT Interceptor             │     │
│  └──────────────────────┬─────────────────────────┘     │
└─────────────────────────│───────────────────────────────┘
                          │  HTTP /api/* (proxied by Vite)
                          ▼
┌─────────────────────────────────────────────────────────┐
│          Node.js Express API Server                     │
│          localhost:8080                                 │
│                                                         │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────┐  │
│  │  express    │  │  jsonwebtoken│  │  bcrypt       │  │
│  │  cors       │  │  (JWT auth)  │  │  (pw hashing) │  │
│  └─────────────┘  └──────────────┘  └───────────────┘  │
│                                                         │
│  Routes: /api/employees  /api/payroll  /api/dashboard   │
│          /api/reports    /api/leaves   /api/attendance   │
│          /api/auth       /api/health                    │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │                 node-postgres (pg)               │   │
│  └───────────────────────┬─────────────────────────┘   │
└──────────────────────────│──────────────────────────────┘
                           │  SQL queries + stored procedures
                           ▼
┌─────────────────────────────────────────────────────────┐
│           PostgreSQL 16  (port 5432)                    │
│           Database: payroll_db                          │
│                                                         │
│  Tables:  employees  │  departments  │  payroll_runs    │
│           payslips   │  users        │  leave_records   │
│           attendance │  salary_components               │
│                                                         │
│  Views:   monthly_payroll_summary                       │
│           department_cost_view                          │
│                                                         │
│  Stored Procedure:  run_payroll(month, year)            │
│  ─ loops all active employees                          │
│  ─ computes gross / deductions / net per type          │
│  ─ inserts payslip rows                                │
│  ─ updates payroll_run status + total_amount           │
└─────────────────────────────────────────────────────────┘

         ┌─────────────────────────────────────┐
         │   C++ Drogon Backend (optional)     │
         │   localhost:8080                    │
         │   CMake + libpqxx + nlohmann/json   │
         │   (same API, compile separately)    │
         └─────────────────────────────────────┘
```

### Request Flow

```
User Action in Browser
        │
        ▼
React Component
  → useQuery / useMutation (React Query)
  → employeeApi.create(data)            ← src/api/employeeApi.ts
  → axios.post('/api/employees', data)  ← JWT header auto-attached
        │
        ▼ Vite proxy: /api → localhost:8080
        │
Node.js Express Router
  → authMiddleware (verify JWT)
  → Validate required fields
  → generateEmpCode() [auto-increment]
  → pool.query(INSERT ...)              ← node-postgres
        │
        ▼
PostgreSQL payroll_db
  → Row inserted into employees
  → TRIGGER: auto-update updated_at
        │
        ▼
201 Created { success, employee, message }
        │
        ▼
React Query invalidates ['employees']
  → Table re-fetches & updates
  → Toast notification shown
```

---

## 🛠️ Tech Stack

### Frontend
| Technology | Version | Purpose |
|-----------|---------|---------|
| React | 18 | UI framework |
| TypeScript | 5 | Type safety |
| Vite | 8 | Build tool + dev server |
| Tailwind CSS | 3 | Utility-first styling with dark mode |
| React Router | v6 | Client-side routing |
| @tanstack/react-query | 5 | Server state management + caching |
| Zustand | 4 | Global client state (auth, theme) |
| React Hook Form | 7 | Form management |
| Zod | 3 | Schema validation |
| Axios | 1 | HTTP client + JWT interceptors |
| Recharts | 2 | Bar, Line, Pie charts |
| Lucide React | latest | Icon library |
| React Hot Toast | 2 | Toast notifications |
| PapaParse | 5 | CSV parse/export |
| react-to-print | 3 | Payslip printing |
| date-fns | 3 | Date formatting |

### Backend (Node.js — Active)
| Technology | Purpose |
|-----------|---------|
| Node.js + Express | REST API server |
| node-postgres (pg) | PostgreSQL driver |
| jsonwebtoken | JWT sign/verify |
| bcrypt | Password hashing |
| cors | Cross-origin headers |
| dotenv | `.env` loader |
| uuid | Unique ID generation |

### Backend (C++ — Optional / Advanced)
| Technology | Purpose |
|-----------|---------|
| Drogon | Async C++ HTTP framework |
| libpqxx | PostgreSQL C++ client |
| nlohmann/json | JSON serialization |
| CMake | Build system |

### Database
| Technology | Purpose |
|-----------|---------|
| PostgreSQL 16 | Primary database |
| uuid-ossp | UUID generation |
| pgcrypto | Password hashing (bcrypt) |
| Custom ENUMs | Type-safe employee/leave/payroll status |
| Stored Procedure | `run_payroll(month, year)` |
| Triggers | Auto-update `updated_at` |
| Views | `department_cost_view`, `monthly_payroll_summary` |

---

## 📁 Project Structure

```
PayrollSystem/
│
├── .env                        # DB credentials (DO NOT commit)
├── .env.example                # Template for .env
├── .gitignore
├── CMakeLists.txt              # C++ backend build config
├── config.json                 # Drogon server config
├── setup_db.bat                # Windows: add PG to PATH + load schema
│
├── sql/
│   ├── schema.sql              # All tables, enums, indexes, views, procedure
│   └── seed.sql                # 10 sample employees + 3 depts + payroll run
│
├── include/                    # C++ header files
│   ├── models/
│   │   ├── Employee.h          # Abstract base class
│   │   ├── FullTimeEmployee.h
│   │   ├── PartTimeEmployee.h
│   │   └── ContractEmployee.h
│   └── db/
│       ├── DatabaseManager.h
│       ├── EmployeeRepository.h
│       └── PayrollRepository.h
│
├── src/                        # C++ implementation
│   ├── models/                 # Employee subclass logic
│   ├── db/                     # DB repositories (libpqxx)
│   ├── controllers/            # Drogon HTTP handlers
│   └── main.cpp
│
├── server/                     # ← Node.js API server (ACTIVE)
│   ├── server.js               # All REST endpoints
│   └── package.json
│
└── frontend/                   # ← React 18 frontend
    ├── index.html
    ├── vite.config.ts          # Port 5173, proxy /api → :8080
    ├── tailwind.config.js
    ├── tsconfig.json
    └── src/
        ├── types/index.ts      # All TypeScript interfaces
        ├── api/                # Axios API modules
        │   ├── axios.ts        # JWT interceptor + 401 handler
        │   ├── authApi.ts
        │   ├── employeeApi.ts
        │   ├── payrollApi.ts
        │   ├── dashboardApi.ts
        │   ├── leaveApi.ts
        │   └── attendanceApi.ts
        ├── store/
        │   ├── authStore.ts    # Zustand: login/logout + localStorage
        │   └── themeStore.ts   # Zustand: dark mode toggle
        ├── components/
        │   ├── layout/
        │   │   ├── Sidebar.tsx   # Role-filtered nav links
        │   │   ├── Header.tsx    # Dark toggle + breadcrumb
        │   │   └── Layout.tsx    # Shell wrapper
        │   └── common/
        │       └── ProtectedRoute.tsx
        ├── pages/
        │   ├── LoginPage.tsx
        │   ├── DashboardPage.tsx
        │   ├── EmployeesPage.tsx
        │   ├── EmployeeDetailPage.tsx
        │   ├── PayrollPage.tsx
        │   ├── LeavePage.tsx
        │   ├── AttendancePage.tsx
        │   ├── ReportsPage.tsx
        │   └── SettingsPage.tsx
        ├── App.tsx             # Router + React Query provider
        ├── main.tsx
        └── index.css           # Tailwind + custom component classes
```

---

## ✅ Prerequisites

Install these before proceeding:

| Tool | Download | Verify |
|------|---------|--------|
| **Node.js** ≥ 18 | [nodejs.org](https://nodejs.org) | `node --version` |
| **PostgreSQL** 16 | [postgresql.org](https://www.postgresql.org/download/) | Check Services |
| **Git** | [git-scm.com](https://git-scm.com) | `git --version` |
| **VS Code** | [code.visualstudio.com](https://code.visualstudio.com) | — |

> **Recommended VS Code Extensions:** ESLint, Prettier, Tailwind CSS IntelliSense, PostgreSQL (by Chris Kolkman)

---

## 🚀 Setup Guide (VS Code)

### Step 1 — Clone the Project

Open VS Code → **Terminal → New Terminal** and run:

```bash
git clone https://github.com/your-username/PayrollSystem.git
cd PayrollSystem
code .
```

Or open the existing folder:
```bash
code "E:\Aarsh JR CPP\PayrollSystem"
```

---

### Step 2 — Configure Environment Variables

Open `.env` in VS Code (already exists). Verify it looks like this:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=payroll_db
DB_USER=postgres
DB_PASSWORD=your_postgres_password

SERVER_PORT=8080
CORS_ORIGIN=http://localhost:5173
```

> Change `DB_PASSWORD` to match your PostgreSQL password.

---

### Step 3 — Setup the Database

#### Option A — Run the batch script (Windows, easiest)
Double-click **`setup_db.bat`** in the project root. It will:
- Add PostgreSQL to PATH
- Create `payroll_db` if missing
- Load `schema.sql` (tables, enums, procedures, views)
- Load `seed.sql` (10 sample employees, 3 departments, payroll run)

#### Option B — Manual (any OS)

```bash
# If psql is not in PATH, find it:
# Windows: C:\Program Files\PostgreSQL\16\bin\psql.exe

# Create database (if it doesn't exist)
psql -U postgres -c "CREATE DATABASE payroll_db;"

# Load schema
psql -U postgres -d payroll_db -f sql/schema.sql

# Load seed data
psql -U postgres -d payroll_db -f sql/seed.sql
```

**Expected output from seed.sql:**
```
INSERT 0 3    ← 3 departments
INSERT 0 7    ← 7 salary components
INSERT 0 10   ← 10 employees
Payroll completed for 3/2026. Employees processed: 10. Total payout: 938090.00
```

---

### Step 4 — Install Backend Dependencies

In the VS Code terminal:

```bash
cd server
npm install
```

---

### Step 5 — Install Frontend Dependencies

Open a **second terminal** in VS Code (`Ctrl+Shift+\`` then `+`):

```bash
cd frontend
npm install --legacy-peer-deps
```

---

### Step 6 — Start the Backend API Server

In Terminal 1 (inside `server/` folder):

```bash
cd server
node server.js
```

**Expected output:**
```
🚀 PayrollPro API → http://localhost:8080
   Health  : http://localhost:8080/api/health
   Employees: http://localhost:8080/api/employees

✅ PostgreSQL connected: payroll_db@localhost:5432
```

> Verify it's healthy: open `http://localhost:8080/api/health` in your browser.

---

### Step 7 — Start the Frontend Dev Server

In Terminal 2 (inside `frontend/` folder):

```bash
cd frontend
npm run dev
```

**Expected output:**
```
  VITE v8.x.x  ready in 263 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

---

### Step 8 — Open the App

Open your browser and go to: **`http://localhost:5173`**

You'll be redirected to the Login page.

---

### Running Both with VS Code Tasks (Optional)

Create `.vscode/tasks.json` in your project root for one-click launch:

```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "Start Backend",
      "type": "shell",
      "command": "node server.js",
      "options": { "cwd": "${workspaceFolder}/server" },
      "group": "build",
      "presentation": { "panel": "dedicated", "reveal": "always" }
    },
    {
      "label": "Start Frontend",
      "type": "shell",
      "command": "npm run dev",
      "options": { "cwd": "${workspaceFolder}/frontend" },
      "group": "build",
      "presentation": { "panel": "dedicated", "reveal": "always" }
    },
    {
      "label": "🚀 Start Full Stack",
      "dependsOn": ["Start Backend", "Start Frontend"],
      "group": { "kind": "build", "isDefault": true }
    }
  ]
}
```

Then press **`Ctrl+Shift+B`** to start both servers at once.

---

## 🌐 API Reference

Base URL: `http://localhost:8080`

### Authentication
| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/login` | `{username, password}` | Login, returns JWT token |

### Employees
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/employees` | List all employees (excludes terminated) |
| GET | `/api/employees/:id` | Get single employee |
| POST | `/api/employees` | Create employee (auto-generates emp_code) |
| PUT | `/api/employees/:id` | Update employee fields |
| DELETE | `/api/employees/:id` | Soft-delete (sets status=terminated) |

### Payroll
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/payroll` | List all payroll runs |
| POST | `/api/payroll/run` | Run payroll for `{month, year}` |
| GET | `/api/payroll/:empId/:month/:year` | Get employee payslip |

### Dashboard & Reports
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/stats` | Headcount + latest payroll KPIs |
| GET | `/api/reports/summary` | Department cost breakdown |

### Leaves & Attendance
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/leaves` | List leave records (filter by employee/status) |
| POST | `/api/leaves` | Submit new leave request |
| PUT | `/api/leaves/:id/approve` | HR approves leave |
| PUT | `/api/leaves/:id/reject` | HR rejects leave |
| GET | `/api/attendance` | Get attendance records (filter by emp/month/year) |

### Health
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Check server + DB status |

---

## 💡 Business Logic

### Salary Calculation by Employee Type

| Employee Type | Gross Formula | Deductions |
|--------------|--------------|-----------|
| **Full-Time** | Basic + HRA (40%) + Bonus | PF (12% of Basic) + Income Tax (slab) |
| **Part-Time** | Hourly Rate × 160 hrs | None |
| **Contract** | Contract Amount | TDS (10%) |

### Indian Income Tax Slabs (Annual)

| Taxable Income | Tax Rate |
|---------------|---------|
| Up to ₹2,50,000 | 0% |
| ₹2,50,001 – ₹5,00,000 | 5% |
| ₹5,00,001 – ₹10,00,000 | 20% |
| Above ₹10,00,000 | 30% |

> Tax is divided by 12 for monthly deduction.
> Taxable income = (Gross × 12) − (PF × 12)

### Auto Employee Code Generation
When adding an employee, the system automatically assigns the next available code:
- Finds the highest `EMPxxx` number in the database
- Increments by 1 with zero-padding: `EMP001` → `EMP002` → `EMP011` → `EMP012`

### Payroll Run (Stored Procedure)
`run_payroll(month INT, year INT)`:
1. Creates (or resets) a `payroll_runs` record for that month/year
2. Iterates all **active** employees
3. Calculates gross, deductions, and net per employee type
4. Inserts a `payslips` row for each employee
5. Updates `payroll_runs.total_amount` and sets status to `completed`
6. Returns a summary string

---

## 👤 Demo Accounts

| Username | Password | Role | Access |
|----------|----------|------|--------|
| `admin` | `Admin@123` | Admin | Full access to all modules |
| `hr_manager` | `HR@123` | HR | Employee + Payroll + Leaves |
| `employee` | `emp123` | Employee | Leaves tab only |

---

## 🗄️ Database Schema

### Tables

| Table | Description |
|-------|-------------|
| `departments` | Dept name, manager, budget |
| `employees` | All employee data with type-specific salary fields |
| `salary_components` | Earning/deduction component definitions |
| `payroll_runs` | One record per month/year payroll batch |
| `payslips` | Per-employee per-run salary breakdown |
| `leave_records` | Leave requests with approval status |
| `attendance` | Daily check-in/check-out with computed hours |
| `users` | Auth users linked to employees |

### Custom ENUMs

```sql
employee_type_enum : fulltime | parttime | contract
employee_status_enum : active | inactive | terminated
payroll_status_enum : pending | processing | completed | failed
leave_type_enum : sick | casual | earned | maternity | unpaid
leave_status_enum : pending | approved | rejected
user_role_enum : admin | hr | employee
```

---

## 🔒 Security Notes

- Passwords stored using **bcrypt** (salted hash)
- JWT tokens expire in **8 hours**
- API auto-logs out frontend on **401 Unauthorized**
- Soft-delete only — employee records are never hard-deleted
- `.env` is in `.gitignore` — credentials never committed

---

## 🤝 Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit: `git commit -m "feat: add my feature"`
4. Push: `git push origin feature/my-feature`
5. Open a Pull Request

---

## 📄 License

MIT License — free to use, modify, and distribute.

---

*Built with ❤️ using React 18 + Node.js + PostgreSQL*
