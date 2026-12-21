# Taskora - Smart Task & Project Management System

Taskora is a full-stack multi-user task and project management application built for the Frigga Cloud Labs Software Developer Internship assessment. It provides private, JWT-protected workspaces backed by MongoDB, with task CRUD, status workflows, dashboard analytics, search, filtering, sorting, and account profile management.

## 1. Project Overview

### Description

Taskora centralizes personal task management in a responsive MERN application. Every signed-in user has a private task workspace; all task reads and mutations are scoped to the authenticated user on the server.

### Problem Statement

Users often manage deadlines and priorities across notes, checklists, and disconnected tools. Taskora provides one authenticated workspace for creating, organizing, monitoring, and completing tasks.

### Objectives

- Provide secure multi-user registration and login.
- Prevent one user from reading or changing another user's tasks.
- Support complete task CRUD and status transitions.
- Display live dashboard and task statistics.
- Provide searchable, filterable, sortable task views.
- Keep frontend and backend behavior aligned through validation and centralized error handling.

## 2. Features

- Registration and login with normalized email addresses, password validation, and bcrypt password hashing.
- Short-lived access JWTs kept in React memory.
- HttpOnly `taskora_refresh` refresh cookie with refresh-session rotation and reuse detection.
- Logout that revokes the server-side refresh session and clears the browser cookie.
- Protected React routes and JWT-protected Express routes.
- Owner-enforced task creation, retrieval, updates, status changes, deletion, search, filters, sorting, and statistics.
- Dashboard totals, status breakdown, priority distribution, category progress, recent tasks, and upcoming deadlines.
- Overdue task calculation.
- Table/card task views, delete confirmation, account profile, loading states, and toast feedback.
- Legacy ownerless task records remain hidden and are preserved.

## 3. Technologies

| Area | Technology |
| --- | --- |
| Frontend | React 18, React Router 7, Axios, Lucide React |
| Styling | Custom HTML5/CSS3 |
| Build tooling | Vite 6 |
| Backend | Node.js, Express 4 |
| Database | MongoDB, Mongoose 8 |
| Authentication | JSON Web Tokens (`jsonwebtoken`) and `bcryptjs` |
| Validation | `express-validator` |
| Middleware/utilities | `cors`, `dotenv` |
| Development | Nodemon |
| Tests | Jest and Supertest |

## 4. Application Architecture

```mermaid
flowchart LR
    Browser["React 18 SPA<br/>Vite"] -->|Axios HTTP + Bearer JWT| API["Express API"]
    Browser -->|HttpOnly refresh cookie| API
    API --> Auth["Auth controllers"]
    API --> Tasks["Task controllers"]
    Auth --> Middleware["Validation and JWT middleware"]
    Tasks --> Middleware
    Middleware --> Models["Mongoose models"]
    Models --> Mongo[("MongoDB")]
```

### Client Architecture

- `client/src/pages` contains route-level screens.
- `client/src/components` contains reusable UI and route layout components.
- `client/src/context/AuthContext.jsx` manages access-token and user state.
- Axios requests use the configured API URL and attach the access JWT.
- `ProtectedRoute` and `PublicOnlyRoute` enforce route-level authentication behavior.

### Server Architecture

- `server/app.js` configures CORS, JSON parsing, logging, routes, and error handling.
- `server/routes` declares authentication and task API endpoints.
- `server/controllers` implements request workflows.
- `server/middleware` validates input, verifies JWT access tokens, and handles object IDs.
- `server/models` defines `User`, `Task`, and `RefreshSession` Mongoose schemas.
- `server/utils` contains JWT, cookie, async, API error, and task helpers.

### Database Structure

- `users`: account identity and bcrypt password hash.
- `refresh_sessions`: refresh user, current token ID, expiry, and revocation state.
- `tasks`: task owner, title, description, priority, status, category, due date, and timestamps.

### Authentication Flow

1. Registration normalizes email and hashes the password.
2. Login verifies credentials and issues a short-lived access JWT.
3. Login creates a server-side refresh session and sets an HttpOnly refresh cookie.
4. Protected API requests require `Authorization: Bearer <accessToken>`.
5. Refresh rotates the refresh token and revokes the session if token reuse is detected.
6. Logout revokes the session and clears the cookie.

## 5. API Routes

Base URL: `http://localhost:5000`

| Method | Route | Authentication | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | MongoDB/API health |
| `POST` | `/api/auth/register` | Public | Register |
| `POST` | `/api/auth/login` | Public | Login |
| `POST` | `/api/auth/refresh` | Refresh cookie | Rotate refresh session |
| `POST` | `/api/auth/logout` | Public | Revoke session and clear cookie |
| `GET` | `/api/auth/me` | Bearer JWT | Current profile and task count |
| `GET` | `/api/tasks/stats` | Bearer JWT | Personal dashboard statistics |
| `GET` | `/api/tasks` | Bearer JWT | Personal search/filter/sort results |
| `GET` | `/api/tasks/:id` | Bearer JWT | Personal task details |
| `POST` | `/api/tasks` | Bearer JWT | Create personal task |
| `PUT` | `/api/tasks/:id` | Bearer JWT | Update personal task |
| `PATCH` | `/api/tasks/:id/status` | Bearer JWT | Change task status |
| `DELETE` | `/api/tasks/:id` | Bearer JWT | Delete personal task |

Task list query options include `search`, `status`, `priority`, `category`, `dueDate`, and `sort`.

## 6. Installation and Setup

### Prerequisites

- Node.js 18 or newer
- npm
- MongoDB running locally or a MongoDB connection URI
- Git

### Clone

```bash
git clone https://github.com/bagwaleomkar/taskora-mern.git
cd taskora-mern
```

### MongoDB

For local MongoDB:

```text
mongodb://127.0.0.1:27017/taskora_db
```

MongoDB must be running before starting the backend.

### Backend Environment

```bash
cd server
cp .env.example .env
npm install
```

Configure `server/.env`:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/taskora_db
NODE_ENV=development
CLIENT_URL=http://localhost:5173
JWT_ACCESS_SECRET=replace_with_a_long_random_access_secret
JWT_REFRESH_SECRET=replace_with_a_long_random_refresh_secret
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
```

Use separate long random values for the access and refresh secrets.

### Frontend Environment

```bash
cd ../client
cp .env.example .env
npm install
```

Configure `client/.env`:

```env
VITE_API_URL=http://localhost:5000
```

## 7. Running the Application

Start the backend:

```bash
cd server
npm start
```

Development mode with Nodemon:

```bash
npm run dev
```

Start the frontend in a separate terminal:

```bash
cd client
npm run dev
```

Open `http://localhost:5173`. The API health endpoint is `http://localhost:5000/api/health`.

## 8. Screenshots

### Dashboard

![Taskora Dashboard](screenshots/dashboard.png)

### All Tasks

![Taskora All Tasks](screenshots/all-tasks.png)

## 9. AI Development Experience

Code0 (GitHub Copilot coding agent) was used as a development assistant during repository review and implementation preparation.

### Code0 Activities

1. **Architecture and security review**
   - **Objective:** Understand the existing MERN structure and assess authentication and task isolation.
   - **Prompt/task:** Review the React pages/context, Express routes/controllers/middleware, Mongoose models, JWT flow, and owner-scoped task queries.
   - **Code0 reviewed:** Client routing, backend route protection, owner filters, password handling, CORS, validation, and database models.
   - **Independent verification:** Routes and behavior were checked against the implementation and backend tests.
   - **Outcome:** No application-wide rebuild was needed; owner-scoped behavior was preserved.

2. **Refresh-token session investigation and implementation attempt**
   - **Objective:** Improve session lifecycle security beyond a stateless refresh token.
   - **Prompt/task:** Investigate refresh-token storage, rotation, logout, and replay detection.
   - **Code0 changed/reviewed:** Added `RefreshSession`, refresh/rotation controller logic, HttpOnly cookie handling, replay revocation, logout revocation, and associated auth tests.
   - **Independent verification:** The implementation was later run against MongoDB and covered by Jest tests.
   - **Outcome:** Refresh-token rotation and reuse detection are implemented and verified by the automated suite.

3. **Test database isolation review**
   - **Objective:** Confirm tests do not use the primary application database.
   - **Prompt/task:** Review Jest setup, database URIs, collection cleanup, and suite isolation.
   - **Code0 reviewed:** The test suites use `taskora_test_db` by default and clean relevant collections.
   - **Independent verification:** The suite was executed locally with MongoDB available.
   - **Outcome:** 3 suites and 20 tests passed.

4. **Final testing and repository review**
   - **Objective:** Verify backend behavior, frontend compilation, repository hygiene, and submission readiness.
   - **Prompt/task:** Run the actual package scripts, inspect Git state, test for secrets, and prepare accurate documentation.
   - **Code0 changed/reviewed:** README, repository ignore rules, test/build evidence, and Git working-tree findings.
   - **Independent verification:** npm test and npm run build were run and their outputs reviewed.
   - **Outcome:** Backend tests passed and the frontend production build completed successfully.

## 10. Testing

### Backend

```bash
cd server
npm test
```

Actual verification on MongoDB:

- Test suites: 3 passed
- Tests: 20 passed
- Test database: `taskora_test_db`
- Covered areas: health, registration, login, invalid credentials, refresh rotation, token reuse, logout, bearer protection, task CRUD, cross-user isolation, validation, search, filters, sorting, and per-user statistics.

### Frontend

```bash
cd client
npm run build
```

Actual verification: Vite completed the production build successfully.

The frontend `package.json` does not define an automated browser test script. Browser workflows should therefore be treated as manual verification rather than a Jest/Playwright automated result.

### Known Limitations

- No server-side pagination; large task lists are returned without pagination.
- No password reset or email verification flow.
- No account-wide "log out all devices" control.
- No automated Cypress or Playwright test script in the frontend package.
- Browser-level refresh behavior should be rechecked after deployment-domain/CORS/cookie configuration changes.

## 11. Repository and Security Notes

- `node_modules`, `.env`, `.env.local`, build output, coverage, logs, and `.code0` state are ignored.
- `.env.example` files contain placeholders only and must not be replaced with real secrets.
- Keep JWT secrets and MongoDB credentials outside source control.
