# ApplyTrack API

Express and MongoDB backend for the ApplyTrack job application manager. It uses ES modules, JWT authentication, Zod validation and a single response format.

## Requirements

- Node.js 18.18 or later (Node 22 recommended)
- npm 9 or later
- MongoDB 6 or later, either local or on Atlas

## Setup

```bash
cd server
npm install
cp .env.example .env        # Windows PowerShell: copy .env.example .env
```

Edit `.env` and set `JWT_SECRET` to a random value of at least 32 characters:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start with nodemon, which restarts on file changes |
| `npm start` | Start without file watching |
| `npm test` | Run the Jest and Supertest suite |

Server startup logs look like this:

```
[db] Connecting to mongodb://***:***@... ...
[db] Connected to database "applytrack" on 127.0.0.1
[server] Listening on http://localhost:5000 (development)
```

Stop the server with `Ctrl+C`. It closes HTTP connections and the database connection before exiting.

## Environment variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `NODE_ENV` | No | `development` | `development`, `test` or `production` |
| `PORT` | No | `5000` | HTTP port |
| `MONGODB_URI` | Yes | none | MongoDB connection string |
| `JWT_SECRET` | Yes | none | Signing secret, at least 32 characters |
| `JWT_EXPIRES_IN` | No | `1d` | Token lifetime, such as `1h` or `7d` |
| `CLIENT_URL` | No | `http://localhost:5173` | Origin allowed by CORS |
| `BCRYPT_SALT_ROUNDS` | No | `12` | Password hashing cost, 10 to 14 |

The server checks these values at startup and exits with a list of problems if any are invalid. Secrets are never hard-coded.

## Database setup

**Local MongoDB with Docker:**

```bash
docker run -d --name applytrack-mongo -p 27017:27017 mongo:7
```

Then set `MONGODB_URI=mongodb://127.0.0.1:27017/applytrack`.

**MongoDB Atlas:** create a cluster, add a database user, allow your IP address under Network Access, and copy the connection string into `MONGODB_URI`. Replace `<username>` and `<password>` with your values.

Mongoose creates the collections and indexes on first use. The tests do not need any database setup, because they start a temporary in-memory MongoDB and never touch `MONGODB_URI`. The first `npm test` run downloads a MongoDB binary (about 100 MB), so it is slower than later runs.

## Response format

Every response has the same top-level fields.

```jsonc
// Success
{ "success": true, "message": "Application created successfully", "data": { "application": { } } }

// Paginated list
{ "success": true, "message": "Applications fetched successfully", "data": [ ],
  "meta": { "page": 1, "limit": 10, "total": 3, "totalPages": 1 } }

// Error
{ "success": false, "code": "VALIDATION_ERROR", "message": "Request validation failed",
  "errors": [ { "field": "company", "message": "Company is required" } ] }
```

Error codes: `VALIDATION_ERROR` (400), `UNAUTHORIZED` (401), `TOKEN_EXPIRED` (401), `INVALID_TOKEN` (401), `NOT_FOUND` (404), `CONFLICT` (409), `PAYLOAD_TOO_LARGE` (413), `INTERNAL_ERROR` (500), `DATABASE_UNAVAILABLE` (503).

## Authentication flow

1. `POST /api/auth/register` or `POST /api/auth/login` sets an `applytrack_session` cookie. The cookie is `HttpOnly`, so page JavaScript cannot read it. The response body contains only `data.user`.
2. The browser sends the cookie automatically on every request to `/api`. The client must use `withCredentials: true`. The server allows credentials only for `CLIENT_URL`.
3. API clients and tests can instead send `Authorization: Bearer <token>`. The server accepts either source, and the cookie takes priority when both are present.
4. The middleware verifies the signature and expiry, then loads the user. Passwords are never returned.
5. When the token expires the API returns `401` with `code: "TOKEN_EXPIRED"`. The client should send the user to the login page.
6. `POST /api/auth/logout` clears the cookie. It works even when the session has already expired. JWTs are stateless, so a copied token stays valid until it expires.
7. In production the cookie is `Secure` with `SameSite=None`, so the API must be served over HTTPS.

## Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | No | Liveness check |
| POST | `/api/auth/register` | No | Create an account |
| POST | `/api/auth/login` | No | Log in (sets the session cookie) |
| POST | `/api/auth/logout` | No | Clear the session cookie |
| GET | `/api/auth/me` | Yes | Current user |
| GET | `/api/applications` | Yes | List with search, filters, sort and pagination |
| POST | `/api/applications` | Yes | Create an application |
| GET | `/api/applications/:id` | Yes | Get one application |
| PUT | `/api/applications/:id` | Yes | Update one or more fields |
| DELETE | `/api/applications/:id` | Yes | Delete an application |
| GET | `/api/dashboard/stats` | Yes | Counts, weekly activity for the last 8 weeks, upcoming interviews and recent applications |

### List query parameters

| Parameter | Values | Default |
|---|---|---|
| `page` | integer, 1 or more | `1` |
| `limit` | integer, 1 to 50 | `10` |
| `search` | text, max 100 characters, matches company or position | none |
| `status` | Applied, Assessment, Interview, Offer, Rejected, Withdrawn | none |
| `jobType` | Full-time, Part-time, Contract, Internship, Freelance | none |
| `sortBy` | `applicationDate`, `company` | `applicationDate` |
| `order` | `asc`, `desc` | `desc` |

### Application fields

`company` and `position` are required. `location`, `jobType`, `salary` (annual number), `status`, `applicationDate`, `interviewDate`, `jobUrl` (http or https), `description` and `notes` are optional. `applicationDate` defaults to now and `status` defaults to `Applied`. An interview date cannot be earlier than the application date.

## Examples

**Register**

```bash
curl -c cookies.txt -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Doe","email":"jane@example.com","password":"Password123"}'
```

```json
{
  "success": true,
  "message": "Account created successfully",
  "data": {
    "user": { "_id": "6761a1f0c2a4b3d4e5f60718", "name": "Jane Doe", "email": "jane@example.com", "createdAt": "2026-12-18T09:05:00.000Z", "updatedAt": "2026-12-18T09:05:00.000Z" }
  }
}
```

**Create an application**

The examples below reuse the session cookie saved by `-c cookies.txt` in the register request. To use a token instead, send `-H "Authorization: Bearer <token>"`, with the token taken from the `applytrack_session` cookie.

```bash
curl -X POST http://localhost:5000/api/applications \
  -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"company":"Acme Corp","position":"Backend Engineer","jobType":"Full-time","salary":120000,"status":"Interview","interviewDate":"2026-12-22T10:00:00.000Z"}'
```

**List with filters**

```bash
curl "http://localhost:5000/api/applications?search=acme&status=Interview&sortBy=company&order=asc&page=1&limit=10" \
  -b cookies.txt
```

**Update**

```bash
curl -X PUT http://localhost:5000/api/applications/6761a2b3c4d5e6f708192a3b \
  -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"status":"Offer"}'
```

**Validation error**

```json
{
  "success": false,
  "code": "VALIDATION_ERROR",
  "message": "Request validation failed",
  "errors": [
    { "field": "company", "message": "Company is required" },
    { "field": "status", "message": "Status must be one of: Applied, Assessment, Interview, Offer, Rejected, Withdrawn" }
  ]
}
```

## Project layout

```
server/
├── app.js               Express app: middleware, routes, error handlers
├── server.js            Startup, listening and graceful shutdown
├── config/              Environment validation and database connection
├── controllers/         Request handlers
├── middleware/          Authentication, validation, errors, 404
├── models/              Mongoose schemas: User, JobApplication
├── routes/              Route definitions
├── validators/          Zod schemas for body, query and params
├── utils/               Errors, response helpers, JWT, query builder, dashboard stats
└── tests/               Jest and Supertest suites with an in-memory database
```

## Security notes

- Passwords are hashed with bcrypt and the hash is never returned.
- Every application query filters by the authenticated user's id. Another user's record returns `404`, so its existence is not revealed.
- Search input is escaped before it reaches a regular expression.
- Request bodies are limited to 100 kB, and unknown fields are stripped.
- Helmet sets secure HTTP headers.
