# WorkSphere — Enterprise SaaS & Agile Operations Platform 🚀

WorkSphere is a multi-tenant, enterprise-grade agile project management, sprint velocity, and collaboration SaaS platform. It incorporates Jira issue tracking, team directory workflows, schedule & deadline calendar assignment, interactive analytics telemetry, and a production-grade authentication and authorization engine built with Node.js, Express, PostgreSQL, Prisma ORM, and Socket.IO.

---

## 🌟 Architecture & Core Features

### 1. Robust Multi-Tenant Authentication & Session Management
- **PostgreSQL & Prisma ORM Engine:** Real relational models for `User`, `Organization`, `OrganizationMember`, `OAuthAccount`, `RefreshToken`, `PasswordResetToken`, and `EmailVerificationToken`.
- **Dual Security Layers:**
  - Secure **HTTP-only cookies** (`accessToken` for 15 minutes, `refreshToken` for 30 days) with `SameSite=Lax`.
  - Optional `Authorization: Bearer <token>` header support for API integrations.
- **Password Security:** Salted hashes generated via `bcryptjs` with 10 salt rounds.
- **Brute-Force & Rate Limiting Protection:** Sliding-window rate limiter on `/api/auth/login` to prevent credential stuffing.
- **Account Enumeration Protection:** Generic safe responses for forgot-password and login failures.
- **Route Protection Middleware:** `requireAuthPage` enforces authentication on dashboard routes (`/`, `/index.html`, `/jira`, `/jira.html`), redirecting unauthenticated traffic to `/login.html?redirect=...`.

### 2. Multi-Provider OAuth Integrations
- **GitHub OAuth:**
  - Full authorization flow: `GET /api/auth/github`
  - Callback & state validation: `GET /api/auth/github/callback`
  - Cancellation handling: Graceful redirection to `/login.html?error=github_cancelled`
  - Account linking via `OAuthAccount` table in PostgreSQL.
- **Google Workspace, Microsoft 365 & Slack Enterprise:**
  - Dynamic status detection via `GET /api/auth/providers`.
  - Informative configuration modal in UI explaining necessary `.env` variables if not configured.

### 3. Sprint Task Delegation & Team Assignment
- **Delegation to Squad:** Assign a task to **"👥 All Team Members (Entire Squad)"** to automatically create tasks for every genuine organization member.
- **Delegation to Teammate:** Assign tasks to specific teammates with real-time socket events and PostgreSQL persistence.
- **Real Team Directory:** Populated dynamically from PostgreSQL database users (`/api/users`).

### 4. Schedule & Deadlines Meeting Engine
- **Calendar Strip:** Interactive 7-day rolling window centered on today.
- **Schedule & Assign Meetings:** Schedule sessions with title, project association, date, time slot, and assigned attendees.
- **Dynamic Meeting Cards:** Renders genuine organizer and attendee avatars from database membership records.
- **Clean Empty States:** Friendly empty state with one-click `+ Schedule` button when no sessions are booked.

### 5. Project Analytics & Velocity Telemetry
- **Delivery Velocity Throughput:** Real-time metrics querying completed tasks, points, and active sprints.
- **View Modes:** Switch seamlessly between `Deals (Bars)` and `Performance (Curve)` across multiple intervals (`Last 7 months`, `Sprint 42`, `Weekly`, `Monthly`).

---

## ⚙️ Environment Variables Reference

Create a `.env` file in the root directory (see `.env.example`):

```ini
# Server & Environment
PORT=3000
NODE_ENV=development
APP_URL=http://localhost:3000

# PostgreSQL Database (Prisma)
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/worksphere?schema=public"

# JWT Authentication Secrets
JWT_SECRET="worksphere_super_secret_jwt_access_key_2026"
JWT_REFRESH_SECRET="worksphere_super_secret_jwt_refresh_key_2026"

# GitHub OAuth 2.0
GITHUB_CLIENT_ID="your_github_client_id_here"
GITHUB_CLIENT_SECRET="your_github_client_secret_here"
GITHUB_CALLBACK_URL="http://localhost:3000/api/auth/github/callback"

# Google OAuth 2.0 (Optional)
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
GOOGLE_CALLBACK_URL="http://localhost:3000/api/auth/google/callback"

# Microsoft 365 OAuth 2.0 (Optional)
MICROSOFT_CLIENT_ID=""
MICROSOFT_CLIENT_SECRET=""
MICROSOFT_CALLBACK_URL="http://localhost:3000/api/auth/microsoft/callback"

# Slack OAuth (Optional)
SLACK_CLIENT_ID=""
SLACK_CLIENT_SECRET=""
SLACK_CALLBACK_URL="http://localhost:3000/api/auth/slack/callback"
```

---

## 🐙 Step-by-Step GitHub OAuth Setup

To enable genuine 1-click Sign In with GitHub:

1. Log into your GitHub account and go to **Settings** &rarr; **Developer Settings** &rarr; **OAuth Apps** (`https://github.com/settings/developers`).
2. Click **New OAuth App**.
3. Fill in the application details:
   - **Application name:** `WorkSphere Enterprise SaaS`
   - **Homepage URL:** `http://localhost:3000`
   - **Application description:** `WorkSphere Agile Project Management & Team Workspaces`
   - **Authorization callback URL:** `http://localhost:3000/api/auth/github/callback`
4. Click **Register application**.
5. Copy your **Client ID**.
6. Click **Generate a new client secret** and copy the secret.
7. Paste both into your `.env` file:
   ```ini
   GITHUB_CLIENT_ID="<your_client_id>"
   GITHUB_CLIENT_SECRET="<your_client_secret>"
   ```
8. Restart the server (`node server.js`). Clicking **GitHub SSO** on `login.html` will now authenticate directly via GitHub.

---

## 💻 How to Run Locally

### 1. Start PostgreSQL
Ensure your PostgreSQL instance is running on port 5432 with database `worksphere`.

### 2. Run Database Migrations
```bash
cd backend
npx prisma db push
npx prisma generate
```

### 3. Start the WorkSphere Server
```bash
node server.js
```

### 4. Access the Application
- **Main Dashboard:** `http://localhost:3000/` (Protected — redirects to login if unauthenticated)
- **Sign In / Register:** `http://localhost:3000/login.html`
- **Jira Workspace:** `http://localhost:3000/jira.html`
