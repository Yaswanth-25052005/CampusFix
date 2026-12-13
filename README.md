# CampusFix – Campus Issue Reporting System

Full-stack MERN web application for reporting, tracking, discussing, and resolving campus maintenance and infrastructure issues, built with role-based separation between students and campus administrators.

---

## Problem Statement & Solution

**Problem:** Campus facility and IT issues (broken lab hardware, Wi-Fi outages, electrical faults, water leaks, cleanliness concerns) are often reported through scattered emails or informal messages, leaving students without status visibility and administrators without a centralized triage queue.

**Solution:** **CampusFix** provides a single web portal where:
- **Students** register/log in, submit categorized and prioritized issue reports, track live status updates, edit or withdraw reports while still `Open`, and communicate on an issue timeline.
- **Administrators** triage campus-wide complaints through a dedicated admin console with server-side filtering, pagination, status transitions (`Open`, `In Progress`, `Resolved`, `Rejected`), resolution notes, and comment replies.

---

## Key Features

### Student Portal
- Secure student registration and JWT-based authentication (`/register`, `/login`) with session persistence across page refreshes.
- Student dashboard (`/dashboard`) displaying derived issue statistics (`Total`, `Open`, `In Progress`, `Resolved`) and recent submissions.
- Issue reporting form (`/issues/new`) with client-side and server-side validation across 8 campus categories and 3 priority levels.
- Filterable **My Issues** view (`/issues`) with status, category, and priority filters.
- Issue details page (`/issues/:id`) supporting editing and confirmed deletion strictly while `status === 'Open'`, plus a chronological comments timeline.

### Admin Console
- Role-protected admin routes (`/admin/dashboard`, `/admin/issues`, `/admin/issues/:id`) guarded by both React Router (`AdminRoute`) and Express middleware (`protect` + `requireAdmin`).
- Campus-wide statistics overview (`Total`, `Open`, `In Progress`, `Resolved`, `Rejected`) and recent complaints feed.
- Server-filtered and paginated issue queue (`status`, `category`, `priority`, `page`, `limit`).
- Status management (`Open`, `In Progress`, `Resolved`, `Rejected`), resolution notes, and chronological admin comments.
- One-time CLI admin provisioning script (`seed:admin`) with no public admin sign-up endpoint.

---

## Screenshots

> _Note: Screenshots are placeholders until captured locally after starting the dev server._

- **[Placeholder]** Landing & Authentication Pages (`/`, `/login`, `/register`) — Navy (`#14213D`), Cream (`#F4EDED`), and Coral (`#FF6B5B`) campus portal UI.
- **[Placeholder]** Student Dashboard & My Issues (`/dashboard`, `/issues`) — Issue statistics summary and filterable list.
- **[Placeholder]** Issue Details & Activity Timeline (`/issues/:id`) — Issue metadata, edit/delete controls for `Open` issues, and chronological comments.
- **[Placeholder]** Admin Console (`/admin/dashboard`, `/admin/issues`, `/admin/issues/:id`) — Campus-wide queue, filters, pagination, and status/resolution management.

---

## Technology Stack

- **Frontend:** React 19, Vite 6, React Router v7, Tailwind CSS v4, Axios
- **Backend:** Node.js (ES Modules), Express 4, `bcryptjs`, `jsonwebtoken`, `dotenv`
- **Database:** MongoDB Atlas (M0) + Mongoose 9
- **Testing:** Node.js built-in test runner (`node:test` + `node:assert/strict`)

---

## Architecture Overview

```mermaid
flowchart LR
    Browser["React + Vite Client\n(AuthContext, Router, Axios)"] -->|"/api/* (Vite Dev Proxy / Reverse Proxy)"| Express["Express.js API Server\n(CORS, Security Headers, JSON Parser)"]
    Express -->|"Public Auth"| AuthRoutes["/api/auth\n(register, login, me)"]
    Express -->|"protect (JWT)"| StudentRoutes["/api/issues & /:id/comments\n(Owner-Scoped Student Endpoints)"]
    Express -->|"protect + requireAdmin"| AdminRoutes["/api/admin/issues & /:id/comments\n(Campus-Wide Admin Endpoints)"]
    AuthRoutes --> MongoDB[("MongoDB Atlas\nUsers, Issues, IssueComments")]
    StudentRoutes --> MongoDB
    AdminRoutes --> MongoDB
```

- **Frontend (`client/`):** React SPA using `AuthContext` to persist JWTs in `localStorage` and restore sessions via `GET /api/auth/me`. An Axios request interceptor attaches `Authorization: Bearer <token>` on every API call. `ProtectedRoute` guards student pages and `AdminRoute` guards `/admin/*` pages.
- **Express API (`server/`):** Organized into `routes/`, `controllers/`, `middleware/`, `models/`, `config/`, and `utils/`. `server/app.js` configures security headers, CORS, JSON parsing (`25kb` limit), route mounts, and centralized 404/error handling (`errorMiddleware.js`). `server/server.js` loads environment variables (`config/env.js`) and connects to MongoDB Atlas (`config/db.js`) before binding HTTP port `5000`.
- **JWT Authentication:** Public registration always assigns `role: 'student'` and hashes passwords with `bcryptjs`. `protect` verifies `HS256` JWT signatures and loads the user from MongoDB; `requireAdmin` enforces `req.user.role === 'admin'`.
- **MongoDB Models:** `User`, `Issue` (with `reportedBy` ref and `resolutionNotes`), and `IssueComment` (with `issue` and `author` refs indexed chronologically).

---

## Project Folder Structure

```text
CampusFix/
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── components/      # FormField, PasswordField, IssueForm, ConfirmModal, StatusBadge,
│   │   │                    # IssueCommentsSection, ProtectedRoute, AdminRoute, PublicOnlyRoute
│   │   ├── context/         # AuthContext (JWT persistence & startup session restoration)
│   │   ├── layouts/         # AuthLayout, DashboardLayout, AdminLayout
│   │   ├── pages/           # Home, Login, Register, Student & Admin pages
│   │   ├── services/        # api.js, authService, issueService, adminService, commentService
│   │   ├── utils/           # issueConstants.js (enums, validation, date formatting)
│   │   ├── App.jsx          # Route definitions
│   │   ├── index.css        # Brand CSS variables & Tailwind v4 @theme tokens
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── server/                  # Express backend (ES Modules)
│   ├── config/              # env.js & db.js
│   ├── controllers/         # auth, issue, adminIssue, comment, health controllers
│   ├── middleware/          # protect, requireAdmin, notFound, errorHandler
│   ├── models/              # User, Issue, IssueComment
│   ├── routes/              # healthRoutes, authRoutes, issueRoutes, adminRoutes
│   ├── scripts/             # seedAdmin.js (CLI admin provisioning)
│   ├── tests/               # auth.test.js, issue.test.js, admin.test.js, comment.test.js
│   ├── utils/               # AppError, jwt, validators
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
├── .gitignore
├── package.json
└── README.md
```

---

## Installation & Local Setup

### 1. Prerequisites
- Node.js `v20+` (developed and tested on Node `v22.18.0`)
- npm `v10+`
- A MongoDB Atlas cluster (M0 Free tier supported)

### 2. Install Dependencies
From the repository root:

```bash
npm run install:all
```

### 3. MongoDB Atlas Setup
1. Create a free M0 cluster in MongoDB Atlas.
2. Under **Database Access**, create a database user with read/write permissions for the `campusfix` database.
3. Under **Network Access**, allow your local IP address (or temporary development access).
4. Copy the Node.js connection string (`mongodb+srv://...`) and include `/campusfix` as the database name.

### 4. Environment Variables
Create local `.env` files from the provided examples (never commit real `.env` files):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

**`server/.env` reference (see [server/.env.example](server/.env.example)):**

| Variable | Description | Example / Default |
| --- | --- | --- |
| `NODE_ENV` | Runtime environment (`development` / `production`) | `development` |
| `PORT` | Express HTTP port | `5000` |
| `CLIENT_URL` | Allowed CORS frontend origin | `http://localhost:5173` |
| `MONGO_URI` | MongoDB Atlas connection string (required) | `mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/campusfix?...` |
| `JWT_SECRET` | Secret key used to sign/verify JWTs (required) | Strong random string |
| `JWT_EXPIRES_IN` | JWT validity duration | `7d` |

**`client/.env` reference (see [client/.env.example](client/.env.example)):**

| Variable | Description | Default |
| --- | --- | --- |
| `VITE_API_URL` | API base URL (`'/api'` uses Vite dev proxy in development) | `/api` |

### 5. Provision an Admin Account (One-Time Setup)
Supply credentials via temporary shell variables (without hardcoding secrets) and run `seed:admin`:

```powershell
$env:ADMIN_NAME="Campus Admin"
$env:ADMIN_EMAIL="admin@campus.edu"
$env:ADMIN_PASSWORD="StrongPassword123!"
npm run seed:admin --prefix server
Remove-Item Env:ADMIN_NAME, Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD
```

If an admin with `ADMIN_EMAIL` already exists, the script exits without modifying it. If a non-admin account already uses that email, it aborts safely.

### 6. Start the Application

```bash
# Run both frontend (http://localhost:5173) and backend (http://localhost:5000) concurrently
npm run dev

# Or run independently
npm run dev:server
npm run dev:client
```

---

## API Endpoints

| Group | Method & Path | Access | Description |
| --- | --- | --- | --- |
| Health | `GET /api/health` | Public | Service health & uptime status |
| Auth | `POST /api/auth/register` | Public | Register a `student` account (`201`) |
| Auth | `POST /api/auth/login` | Public | Authenticate user & issue JWT (`200`) |
| Auth | `GET /api/auth/me` | Protected | Return authenticated user profile (`200`) |
| Student Issues | `POST /api/issues` | Protected | Create issue attributed to `req.user` (`201`) |
| Student Issues | `GET /api/issues` | Protected | List authenticated student's issues (`200`) |
| Student Issues | `GET /api/issues/:id` | Protected | Get own issue details (`200` / `404`) |
| Student Issues | `PATCH /api/issues/:id` | Protected | Edit own `Open` issue (`200`) |
| Student Issues | `DELETE /api/issues/:id` | Protected | Delete own `Open` issue (`200`) |
| Student Comments | `GET /api/issues/:id/comments` | Protected | Chronological comments on own issue (`200`) |
| Student Comments | `POST /api/issues/:id/comments` | Protected | Add comment to own issue (`201`) |
| Admin Issues | `GET /api/admin/issues` | Admin | Filterable (`status`, `category`, `priority`) & paginated list (`200`) |
| Admin Issues | `GET /api/admin/issues/:id` | Admin | Get any issue details (`200` / `404`) |
| Admin Issues | `PATCH /api/admin/issues/:id/status` | Admin | Update status & optional `resolutionNotes` (`200`) |
| Admin Comments | `GET /api/admin/issues/:id/comments` | Admin | Chronological comments on any issue (`200`) |
| Admin Comments | `POST /api/admin/issues/:id/comments` | Admin | Add admin comment to any issue (`201`) |

---

## Testing & Build Verification

```bash
# Run all backend integration test suites against MongoDB Atlas
npm test

# Build frontend production bundle
npm run build
```

**Observed Automated Results:**
- **Backend Integration Suites (`npm test` / `node --test tests/*.test.js`):**
  - `server/tests/auth.test.js`: 4/4 passed (security headers, malformed JSON `400`, student-only registration, bcrypt hashing, duplicate `409`, login, expired/invalid/deleted-user JWT checks)
  - `server/tests/issue.test.js`: 5/5 passed (health, `401` guards, field & ObjectId validation, `req.user` ownership, cross-student `404` isolation, student `status` `403` lock, `Open`-only edit/delete)
  - `server/tests/admin.test.js`: 6/6 passed (`provisionAdmin` idempotency, `401`/`403` RBAC, cross-student listing, filtering, pagination, query-pollution rejection, status + resolution notes)
  - `server/tests/comment.test.js`: 5/5 passed (`401`/`403` guards, cross-student `404` isolation, message validation, status immutability, safe `name`/`role` author fields, chronological sorting)
  - **Total:** 4 suites, 20 tests, 20 passed, 0 failed.
- **Frontend Production Build (`npm run build`):** Passed via `vite build` (`131` modules transformed).

---

## Security Considerations

- Passwords are hashed with `bcryptjs` (`10` salt rounds) and excluded from queries/JSON serialization (`select: false` and `toJSON` transform).
- `JWT_SECRET` is loaded strictly from environment variables with no hardcoded fallback; `HS256` is explicitly enforced during signing and verification.
- Public registration strictly forces `role: 'student'`; admin accounts can only be provisioned via CLI (`seed:admin`).
- Student issue endpoints scope queries by `reportedBy: req.user._id` and return `404` for inaccessible records to avoid leaking existence.
- Express disables `x-powered-by`, sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: no-referrer`, and bounds JSON/URL-encoded bodies to `25kb`.

---

## Known Limitations

- **Stateless JWTs & Rate Limiting:** Tokens remain valid until expiration (`logout` clears client `localStorage`); rate limiting on auth/API endpoints is not yet added.
- **Text-Only Reports:** Image/file attachments and email notifications are out of scope for this phase.
- **Production API Routing:** `client/src/services/api.js` defaults `baseURL` to `/api`; separate-origin production deployments require setting `VITE_API_URL` and configuring `CLIENT_URL` on the server.
- **Manual Browser Checks:** Backend integration suites and live Vite `/api` proxy scripts were executed automatically; interactive browser UI walkthroughs in Chrome are performed manually.

---

## AI-Assisted Development Disclosure

- **Antigravity:** Assisted with phased architecture scaffolding, backend controllers/models/tests, frontend React/Tailwind implementation, security review, and documentation across Stages 1–12.
- **CodeZero (Code0):** _[Document here only if you actually used CodeZero for specific reviews, tests, or debugging; otherwise state that CodeZero was not used or remove this line before publishing.]_
- **Developer Ownership:** Local MongoDB Atlas M0 cluster setup, environment secret configuration (`server/.env`), live server execution, manual UI/browser testing, and final code/commit review were performed and verified directly by the repository author.
