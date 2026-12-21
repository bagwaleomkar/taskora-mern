# Taskora – Smart Task & Project Management System

A full-stack multi-user **MERN** web application built for the Software Developer Internship technical assessment at **Frigga Cloud Labs**. Each registered user gets a private, JWT-protected workspace backed by MongoDB where they can manage tasks, monitor upcoming and overdue deadlines, and track real-time productivity analytics.

---

## 1. Project Description

Taskora is a clean, responsive SaaS-style task and project management platform built with **React.js (Vite)**, **Node.js**, **Express.js**, and **MongoDB (Mongoose)**. Every statistic, chart, list, search query, filter, and status update operates against live database records through a validated, authenticated REST API.

---

## 2. Problem Statement

Students, developers, and small teams often juggle tasks across scattered notes and static checklists with no structured way to prioritize work, track deadlines, or keep personal tasks private. Taskora centralizes task creation, status tracking, searching, filtering, sorting, and analytics inside one secure multi-user workspace.

---

## 3. Features

- **Multi-User Authentication & Account Security**
  - User registration with full name, unique normalized email, strong password checklist (8+ chars, upper/lower/number/special), and confirm password validation.
  - Salted `bcryptjs` password hashing (`select: false` on schema; never returned in API responses).
  - Secure login issuing a **short-lived JWT access token** (held only in React memory) plus a **7-day HttpOnly, SameSite=Lax refresh token cookie** (`Secure` in production) for persistent sessions across browser refreshes.
  - Silent single-flight access token refresh interceptor in Axios.
  - Protected routes, public-only auth route redirects, Account Profile page (`/profile`), Navbar account dropdown menu, and Logout button.
- **Strict User-Specific Task Isolation**
  - Every task document carries a required indexed `owner` reference (`ObjectId` → `User`).
  - Backend forces `owner: req.user.id` from the verified JWT on creation (ignoring any client-supplied `owner`).
  - Every read, search, filter, sort, update, status transition, delete, and statistics aggregation enforces `{ owner: req.user.id }` directly inside MongoDB queries.
  - Cross-user task access returns `404 Not Found` without exposing whether another user's task ID exists.
- **Dynamic Dashboard & Analytics**
  - Live per-user statistics: Total, Completed, Pending, In Progress, Overdue tasks, and Completion Percentage.
  - Pure React + CSS/SVG status donut ring, status breakdown bars, priority distribution, and category completion progress.
  - Recent Tasks, Upcoming Deadlines, personalized welcome greeting, and friendly empty state.
- **Complete Task CRUD, Search, Filter & Sort**
  - Table view and Card Grid view toggle with delete confirmation modal.
  - Backend-powered search across title/description (ReDoS-safe regex escaping).
  - Filter by Status (including dynamic `Overdue`), Priority, Category, and Due Date (`overdue`, `today`, `week`, `upcoming`, `none`, or `YYYY-MM-DD`).
  - Sort by Newest first, Oldest first, Due date ascending/descending (undated last).
- **Task Details & Status Workflow**
  - Full detail view with metadata and one-click `Pending → In Progress → Completed` workflow stepper.
  - Dynamic **Overdue** calculation evaluated against UTC start-of-day.

---

## 4. Technologies Used

### Frontend
- React.js 18 (Hooks & Context API)
- JavaScript (ES2022)
- HTML5 & CSS3 (custom design system)
- Vite 6
- Axios
- React Router DOM 7
- Lucide React (icons)

### Backend
- Node.js
- Express.js 4
- Mongoose 8
- bcryptjs
- jsonwebtoken
- express-validator 7
- cors
- dotenv
- Nodemon (development)

### Database & Testing
- MongoDB (`taskora_db`, collections: `users`, `tasks`)
- Jest & Supertest

---

## 5. Authentication & JWT Workflow

1. **Register (`POST /api/auth/register`)**: Validates fields, normalizes email to lowercase, rejects duplicates (`409`), hashes password with `bcryptjs` (10 salt rounds), stores user in `users`, and returns safe profile info without `password`.
2. **Login (`POST /api/auth/login`)**: Verifies credentials via `bcrypt.compare`, signs a short-lived access JWT (`sub = user._id`, `type = 'access'`, default `15m`) and a refresh JWT (`sub = user._id`, `type = 'refresh'`, default `7d`), sets the refresh token as an `HttpOnly; SameSite=Lax; Path=/api/auth` cookie (`Secure` in production), and returns `{ accessToken, user }`.
3. **Protected Requests**: Axios attaches `Authorization: Bearer <accessToken>` from React memory. `protect` middleware verifies the signature, expiration, token type, and active user record in MongoDB, then attaches `req.user` (`id`, `name`, `email`, timestamps). Missing/invalid/expired tokens return `401`.
4. **Browser Refresh / Silent Renewal (`POST /api/auth/refresh`)**: On app mount (or if an access token expires during use), Axios sends the `HttpOnly` refresh cookie (`withCredentials: true`). The server verifies the cookie, rotates it, and returns a fresh in-memory `accessToken` + safe user profile.
5. **Logout (`POST /api/auth/logout`)**: Clears the `HttpOnly` refresh cookie and wipes React auth state + in-memory token. Protected pages immediately redirect to `/login`.

---

## 6. Database Schemas

Database: `taskora_db`

### Collection: `users`
| Field | Type | Rules / Notes |
| --- | --- | --- |
| `name` | `String` | Required, trimmed, 2–80 chars |
| `email` | `String` | Required, unique, trimmed, lowercase, valid email format |
| `password` | `String` | Required, min 8 chars, hashed via `bcryptjs`, `select: false` |
| `createdAt` / `updatedAt` | `Date` | Managed by Mongoose `timestamps` |

### Collection: `tasks`
| Field | Type | Rules / Notes |
| --- | --- | --- |
| `owner` | `ObjectId` | Ref `User`, required, indexed — enforces private task ownership |
| `title` | `String` | Required, trimmed, 1–120 chars |
| `description` | `String` | Default `""`, trimmed, max 2000 chars |
| `priority` | `String` | Enum: `Low`, `Medium`, `High` (default `Medium`) |
| `status` | `String` | Enum: `Pending`, `In Progress`, `Completed` (default `Pending`) |
| `category` | `String` | Default `"Other"`, trimmed, max 50 chars |
| `dueDate` | `Date` | Optional, default `null` |
| `createdAt` / `updatedAt` | `Date` | Managed by Mongoose `timestamps` |
| `isOverdue` | `Boolean` (virtual) | Dynamically true when `status !== 'Completed'` and `dueDate < startOfTodayUTC` |

Compound owner-scoped indexes on `{ owner: 1, createdAt: -1 }`, `{ owner: 1, status: 1 }`, `{ owner: 1, status: 1, dueDate: 1 }`, `{ owner: 1, priority: 1 }`, `{ owner: 1, category: 1 }`.

### Existing / Legacy Data Migration
Any pre-auth tasks stored in `taskora_db.tasks` without an `owner` field are **preserved untouched** (never deleted or assigned arbitrarily) and remain hidden from all user accounts. Inspect or explicitly assign them with:

```bash
cd server
node scripts/assignLegacyTaskOwner.js                                # dry run (default)
node scripts/assignLegacyTaskOwner.js --email=user@example.com --apply
```

---

## 7. API Documentation

Base URL: `http://localhost:5000`

### Standard Response Format
```json
{ "success": true, "message": "...", "data": {} }
```
```json
{ "success": false, "message": "Meaningful error message" }
```

### Health Endpoint
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Service & MongoDB connection health status |

### Authentication Endpoints
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new user (`name`, `email`, `password`, `confirmPassword`) |
| `POST` | `/api/auth/login` | Public | Verify credentials, return `{ accessToken, user }`, set HttpOnly refresh cookie |
| `POST` | `/api/auth/refresh` | Cookie | Issue fresh access token & rotate HttpOnly refresh cookie |
| `POST` | `/api/auth/logout` | Public | Clear HttpOnly refresh cookie |
| `GET` | `/api/auth/me` | Bearer JWT | Return authenticated user profile & private task count |

### Task Endpoints (All Protected & Owner-Scoped)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/tasks/stats` | Bearer JWT | Live per-user dashboard statistics & charts data |
| `GET` | `/api/tasks` | Bearer JWT | List user's tasks (`?search=&status=&priority=&category=&dueDate=&sort=`) |
| `GET` | `/api/tasks/:id` | Bearer JWT | Retrieve a single task owned by user (`404` otherwise) |
| `POST` | `/api/tasks` | Bearer JWT | Create task assigned strictly to `req.user.id` |
| `PUT` | `/api/tasks/:id` | Bearer JWT | Update task owned by user |
| `PATCH` | `/api/tasks/:id/status` | Bearer JWT | Update status of task owned by user |
| `DELETE` | `/api/tasks/:id` | Bearer JWT | Delete task owned by user |

---

## 8. Environment Setup & Running Locally

### Backend (`server/.env`)
Copy `server/.env.example` to `server/.env` and set strong random secrets:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/taskora_db
NODE_ENV=development
CLIENT_URL=http://localhost:5173
JWT_ACCESS_SECRET=your_random_access_secret
JWT_REFRESH_SECRET=your_random_refresh_secret
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
```

### Frontend (`client/.env`)
Copy `client/.env.example` to `client/.env`:

```env
VITE_API_URL=http://localhost:5000
```

> **Note on Cookies in Local Dev:** Open the frontend via `http://localhost:5173` (matching `CLIENT_URL` and `VITE_API_URL` host `localhost`) so `SameSite=Lax` HttpOnly refresh cookies are sent cleanly across refreshes.

### Install & Start
```bash
# Backend
cd taskora/server
npm install
npm run dev     # or npm start

# Frontend
cd ../client
npm install
npm run dev
```

---

## 9. Testing & Verification Results

### Automated Backend Tests (`npm test` in `server/`)
Executed with **Jest** & **Supertest** against isolated `taskora_test_db`:
- **Result**: `3/3` test suites passed, `18/18` tests passed (`0` Mongoose warnings).
- Suites:
  - `tests/health.test.js` — MongoDB connection, `/api/health`, 404 route handling.
  - `tests/auth.test.js` — registration, email normalization, bcrypt hashing, duplicate email rejection (`409`), weak password/mismatch rejection (`400`), login JWT `sub` & HttpOnly cookie flags, invalid credentials (`401`), `/api/auth/me`, `/api/auth/refresh`, `/api/auth/logout`, missing/malformed/expired token rejection (`401`).
  - `tests/tasks.test.js` — unauthenticated `401` enforcement on every task endpoint, spoofed `body.owner` ignored, validation/malformed JSON, User A (3 tasks) vs. User B (2 tasks) isolation, legacy ownerless task hidden, blocked cross-user `GET`/`PUT`/`PATCH`/`DELETE` (`404` with User B record intact), per-user stats, and cross-user search/filter/sort isolation.

### End-to-End Multi-User Browser Verification (`http://localhost:5173`)
Verified across 13 steps using two separate user accounts (**Aarav Sharma** and **Meera Nair**):
- Unauthenticated `/` redirects to `/login`.
- Registration form password strength bar (`Strong` on all 5 criteria) + redirect to `/login` with pre-filled email.
- User A login → personalized `"Welcome back, Aarav"` dashboard, empty state (legacy ownerless task hidden), created 3 tasks, verified `Total=3 / Completed=1 / In Progress=1 / Pending=1`.
- Full browser page reload maintained User A's authenticated session via HttpOnly refresh cookie.
- `/profile` showed accurate account details and `Private Tasks Owned: 3`.
- Logout cleared access and redirected `/tasks` back to `/login`.
- User B registered, logged in, saw empty Dashboard (`Total=0`), created 2 tasks.
- Switching back to User A confirmed only User A's 3 tasks appeared, searching `"Beta"` returned `0` results, and manually navigating to User B's task ID URL returned HTTP `404` (`"Task not found"`).

---

## 10. Screenshots

- Authenticated Dashboard: `screenshots/dashboard.png`
- All Tasks (Table & Cards): `screenshots/all-tasks.png`

---

## 11. Code0 AI Development Experience

> **Note:** Document the 3–5 actual activities you performed with Code0 during your assessment below.

1. **[Activity 1 Title]:** *(Describe the prompt/task, what Code0 assisted with, and how you reviewed or modified the result.)*
2. **[Activity 2 Title]:** *(Describe the prompt/task, what Code0 assisted with, and how you reviewed or modified the result.)*
3. **[Activity 3 Title]:** *(Describe the prompt/task, what Code0 assisted with, and how you reviewed or modified the result.)*

---

## 12. Known Limitations & Future Enhancements

- Refresh tokens are stateless signed JWTs in HttpOnly cookies without a server-side token revocation collection yet (single-device logout clears the cookie; adding a DB-backed refresh token store would support multi-device "log out everywhere").
- No password reset / email verification flow yet (requires an external email provider outside the core stack).
- Tasks are not yet paginated for very large datasets.
- Future enhancements: server-side pagination, Kanban board view, subtasks/comments, role-based shared team workspaces, and automated Playwright/Cypress E2E tests.

---

## 13. License

Licensed under the [MIT License](LICENSE).
