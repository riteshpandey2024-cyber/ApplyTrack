# ApplyTrack

ApplyTrack is a web application for tracking job applications. Users record each application with its company, role, status, dates, and notes, then search, filter, and sort them, follow upcoming interviews, and see progress on a dashboard.

## 1. Problem statement

Job seekers often track applications in spreadsheets or scattered notes. Deadlines and interviews get missed, and it is hard to see where each application stands. ApplyTrack keeps every application in one place, shows what needs attention next, and keeps each user's data private.

## 2. Key features

- Account registration, login, logout, and session restoration on page refresh.
- Dashboard with status totals, a status distribution chart, weekly activity for the last 8 weeks, upcoming interviews (next 7 days), and recent applications.
- Application list with search (company or position), status and job type filters, sorting, and pagination.
- Add, view, edit, and delete applications. Deletion asks for confirmation.
- Form validation that matches the server rules, with field-level error messages.
- Responsive layout: a sidebar on desktop and a drawer on mobile.
- Data isolation: each user sees and changes only their own applications.

## 3. Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite 6, React Router 7, Tailwind CSS 4, Axios, Recharts, Lucide icons |
| Backend | Node.js (18.18 or later), Express 4, Mongoose 8, Zod 3, bcrypt, jsonwebtoken, Helmet, CORS, Morgan, cookie-parser |
| Database | MongoDB (5.0 or later; tested with 7.0) |
| Testing | Jest 29 and Supertest (backend), Vitest 3 and React Testing Library (frontend), Playwright (browser checks) |
| Quality | ESLint 10 (both apps) |

## 4. Architecture

```
Browser (React SPA, port 5173)
   │  Axios, credentials: true (HttpOnly session cookie)
   ▼
Express API (port 5000, /api)
   │  helmet → cors → cookie-parser → json (100 kB) → routes
   │  route → authenticate → validate (Zod) → controller → model
   │  errors → centralized error handler (standard JSON envelope)
   ▼
MongoDB
   users (bcrypt password hashes)
   jobapplications (userId reference, indexed by user)
```

- **Server** follows an MVC-style layout: routes map URLs to controllers, validators check input, models define persistence, and middleware handles authentication, validation, and errors.
- **Client** separates pages (screens), components (reusable UI, grouped by feature), services (API calls), hooks (data loading and state), and context (the signed-in user).

## 5. Folder structure

```
ApplyTrack/
├── client/                    React frontend (Vite)
│   ├── src/
│   │   ├── components/        Reusable UI: common, layout, applications, dashboard
│   │   ├── context/           Authentication state (AuthContext, provider)
│   │   ├── hooks/             Data-loading and state hooks
│   │   ├── pages/             One file per screen
│   │   ├── services/          Axios instance and API functions
│   │   ├── utils/             Validators, formatters, payload mapping, error handling
│   │   └── test/              Vitest setup
│   ├── eslint.config.js
│   ├── vite.config.js
│   └── .env.example
├── server/                    Express API
│   ├── config/                Environment validation, database connection
│   ├── controllers/           Request handling for auth, applications, dashboard
│   ├── middleware/            Authentication, validation, error handling
│   ├── models/                Mongoose schemas (User, JobApplication)
│   ├── routes/                Route definitions under /api
│   ├── validators/            Zod schemas for request input
│   ├── utils/                 Shared helpers (responses, JWT, query building, statistics)
│   ├── tests/                 Jest and Supertest suites with an isolated test database
│   ├── app.js                 Express app (no listening)
│   ├── server.js              Starts the server and handles shutdown
│   ├── eslint.config.js
│   └── .env.example
├── qa/browser/                Browser end-to-end and UI checks (Playwright, Python)
├── README.md                  This file
├── TESTING.md                 Test methodology, cases, results, bugs, and limitations
├── CODE0_USAGE.md             Development assistant usage report
└── .gitignore
```

`server/README.md` and `client/README.md` hold detailed notes for each app, including the full API reference.

## 6. Prerequisites

- Node.js 18.18 or later (tested with 22.23.5) and npm
- MongoDB 5.0 or later, either local or MongoDB Atlas
- Google Chrome, only if you want to run the browser checks in `qa/browser/`
- Python 3 with Playwright, only for the browser checks

## 7. Installation

```bash
# From the project root
cd server && npm install
cd ../client && npm install
```

## 8. Environment configuration

Each application has an `.env.example` file. Copy it and fill in the values.

```bash
cd server && cp .env.example .env
cd ../client && cp .env.example .env
```

**Server (`server/.env`)**

| Variable | Example | Purpose |
|---|---|---|
| `NODE_ENV` | `development` | `development`, `test`, or `production` |
| `PORT` | `5000` | API port |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/applytrack` | MongoDB connection string |
| `JWT_SECRET` | 32 or more random characters | Signs session tokens. The server refuses to start if it is missing or shorter than 32 characters. |
| `JWT_EXPIRES_IN` | `1d` | Session lifetime |
| `CLIENT_URL` | `http://localhost:5173` | The only origin allowed to call the API with cookies |
| `BCRYPT_SALT_ROUNDS` | `12` | Password hashing cost (10 to 14) |

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

**Client (`client/.env`)**

| Variable | Example | Purpose |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000/api` | API base URL. Leave it as `/api` to use the Vite dev proxy instead. |

Never commit `.env` files. The root `.gitignore` excludes them.

## 9. MongoDB setup

**Local:** install MongoDB Community Server and start it. The default `MONGODB_URI` connects to `mongodb://127.0.0.1:27017/applytrack`. The database and collections are created automatically on first write.

**MongoDB Atlas:** create a cluster, add a database user, and allow your IP address. Then set:

```
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/applytrack
```

Use a placeholder password in examples, and replace it only in your local `.env`.

Indexes are created by Mongoose when the server starts. Relevant indexes are on `jobapplications` for `{userId, applicationDate}`, `{userId, company}`, `{userId, status}`, and `{userId, interviewDate}`.

## 10. Starting the backend

```bash
cd server
npm run dev      # development, restarts on change (nodemon)
# or
npm start        # plain node
```

Check that it is running:

```bash
curl http://localhost:5000/api/health
```

## 11. Starting the frontend

In a second terminal:

```bash
cd client
npm run dev      # http://localhost:5173
```

Run both at the same time. Open `http://localhost:5173`, register an account, and start adding applications.

For a production build:

```bash
cd client && npm run build && npm run preview
```

## 12. API documentation

The full reference (request and response shapes, query parameters, and field rules) is in `server/README.md`. Summary:

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/health` | No | Health check |
| POST | `/api/auth/register` | No | Create an account |
| POST | `/api/auth/login` | No | Log in (sets session cookie) |
| POST | `/api/auth/logout` | No | Clear the session cookie |
| GET | `/api/auth/me` | Yes | Current user |
| GET | `/api/applications` | Yes | List with `page`, `limit`, `search`, `status`, `jobType`, `sortBy`, `order` |
| POST | `/api/applications` | Yes | Create |
| GET | `/api/applications/:id` | Yes | Get one |
| PUT | `/api/applications/:id` | Yes | Update one or more fields |
| DELETE | `/api/applications/:id` | Yes | Delete |
| GET | `/api/dashboard/stats` | Yes | Counts, weekly activity, upcoming interviews, recent applications |

Responses use one envelope. Success: `{ success, message, data }`. Errors: `{ success: false, code, message, errors }`. Lists also return `meta` with `page`, `limit`, `total`, and `totalPages`.

## 13. Authentication

- Registration and login set an `applytrack_session` cookie containing a signed JWT (HS256).
- The cookie is `HttpOnly`, so page scripts cannot read it. It is `Secure` and `SameSite=None` in production, and `SameSite=Lax` in development.
- Requests may also send `Authorization: Bearer <token>`, for API clients and tests. The cookie takes priority when both are present.
- Passwords are hashed with bcrypt and never returned. They are limited to 72 bytes, the bcrypt limit.
- Every application query filters by the signed-in user's ID. Another user's records return 404.
- Expired sessions return `TOKEN_EXPIRED`, and the app sends the user back to the login page with a notice.

## 14. Testing

**Backend (Jest and Supertest):** uses an isolated in-memory MongoDB, so it never touches your configured database. The first run downloads a MongoDB binary, which needs network access.

```bash
cd server && npm test      # 65 tests
```

**Frontend (Vitest and React Testing Library):**

```bash
cd client && npm test      # 49 tests
```

**Browser checks (Playwright):** run against the live stack. Start MongoDB, the server, and the client first, then:

```bash
pip install playwright && python -m playwright install chromium
python qa/browser/run_e2e.py   # 18 workflow checks
python qa/browser/ui_qa.py     # 14 UI checks
```

Set `CHROME_PATH` to use a specific Chrome binary. `run_e2e.py` stops and restarts the API during one check, so run it against a development database only.

**Lint:**

```bash
cd server && npm run lint
cd client && npm run lint
```

**Build:**

```bash
cd client && npm run build
```

Results, methodology, and the list of bugs found and fixed are in `TESTING.md`.

## 15. Known limitations

- Login and registration have no rate limiting yet, so repeated guessing is not slowed down.
- Cookie-authenticated requests have no CSRF token. Protection relies on `SameSite` cookies and the single allowed origin.
- Logout clears the cookie, but a copied token stays valid until it expires (1 day by default). Tokens cannot be revoked server-side.
- Registration reveals whether an email is already registered (409).
- Dashboard weeks are counted in UTC.
- Status and job type lists are defined in both the client and the server.
- Browser checks are run manually, not in CI.
- Production npm audit advisories remain. Fixing them needs major upgrades (mongoose 9, bcrypt 6, zod 4).
- The application has not been deployed. Deployment is not part of this project's current state.

The full list, with manual verification steps, is in `TESTING.md` section 8 and section 9.

## 16. Development documentation

- `TESTING.md`: testing methodology, test cases with results, bugs found and fixed, security review, and known limitations.
- `CODE0_USAGE.md`: report on Code0 use as a development assistant. Some sections still contain placeholders for details the developer must supply.
# ApplyTrack
