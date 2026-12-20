# ApplyTrack: Testing and Quality Report

This report records what was executed, what passed, what failed, and what was fixed. A test is marked **Pass** only when it was run and its assertions held. Items that could not be run are marked **Not run** and listed under Manual verification.

## 1. Testing methodology

The audit used four layers, each run against the code in this folder:

1. **Backend automated tests** (Jest 29 + Supertest, ES modules). Each test file starts an isolated in-memory MongoDB, so no test touches a development or production database.
2. **Frontend automated tests** (Vitest 3 + React Testing Library + jsdom). API services are mocked, so these tests run without a server.
3. **Browser end-to-end and UI checks** (Python Playwright driving Google Chrome). These run against the real stack: Vite on port 5173, the Express API on port 5000, and a real MongoDB 7.0.24 process with a persistent data folder. The browser calls the API across origins, so CORS and cookies are exercised for real.
4. **Static and code review**: security review, unused dependency and import scan, index-plan check, and component size review.

Bugs were fixed by writing a failing test first, confirming it failed for the right reason, then making the fix and confirming the test passed.

## 2. Test environment

| Item | Value |
|---|---|
| OS / shell | Linux (sandbox) |
| Node.js / npm | 22.23.5 / 10.9.9 |
| MongoDB | 7.0.24 (`mongod`, local, persistent data folder) for end-to-end; `mongodb-memory-server` for Jest |
| API | `http://localhost:5000/api`, `NODE_ENV=development` (tests force `NODE_ENV=test`) |
| Client | Vite 6 dev server, `http://localhost:5173`, `VITE_API_URL=http://localhost:5000/api` |
| Browser | Google Chrome, headless, viewports 375×812 and 1280×900 |
| Backend tools | Jest 29, Supertest, mongodb-memory-server 10 |
| Frontend tools | Vitest 3.2, @testing-library/react 16, @testing-library/user-event 14, @testing-library/jest-dom 6, jsdom 26 |
| Test data | Unique emails per run (for example `qa.main.<random>@example.com`). Each run creates its own users and never reads or deletes accounts it did not create. |

### Commands

```bash
cd server && npm test            # backend: 65 tests
cd client && npm test            # frontend unit and component: 49 tests
cd client && npm run build       # production build check
python3 qa/browser/run_e2e.py    # 18 end-to-end workflow checks (needs the stack running)
python3 qa/browser/ui_qa.py      # 14 UI quality checks (needs the stack running)
```

## 3. Test cases

### 3.1 Backend: authentication (`server/tests/auth.test.js`, 18 tests)

| Test Case | Expected Result | Actual Result | Status |
|---|---|---|---|
| Register a new user | 201, user returned without password, HttpOnly session cookie set, no token in body | As expected | Pass |
| Password stored as bcrypt hash | Stored value starts with `$2` | As expected | Pass |
| Register duplicate email (any letter case) | 409 `CONFLICT`, field error on `email` | As expected | Pass |
| Register with invalid fields | 400 `VALIDATION_ERROR` with field errors | As expected | Pass |
| Register with malformed JSON | 400, no stack trace | As expected | Pass |
| Login with valid credentials | 200, user returned, HttpOnly cookie set | As expected | Pass |
| Login with wrong password | 401 "Invalid email or password" | As expected | Pass |
| Login with unknown email | Same 401 message as wrong password (no account enumeration on login) | As expected | Pass |
| Login with missing fields | 400 | As expected | Pass |
| `/auth/me` with no token | 401 `UNAUTHORIZED` | As expected | Pass |
| `/auth/me` with malformed token | 401 `INVALID_TOKEN` | As expected | Pass |
| `/auth/me` with token signed by another secret | 401 | As expected | Pass |
| `/auth/me` with expired token | 401 `TOKEN_EXPIRED` | As expected | Pass |
| `/auth/me` with valid token | 200, current user | As expected | Pass |
| Unknown route | 404 with standard error shape | As expected | Pass |
| Authenticate with only the session cookie | 200 | As expected | Pass |
| Logout clears the cookie; cookie no longer authenticates | Cookie cleared, `/auth/me` returns 401 | As expected | Pass |
| Logout with an already-expired token | 200 | As expected | Pass |

### 3.2 Backend: applications (`server/tests/applications.test.js`, 25 tests)

| Test Case | Expected Result | Actual Result | Status |
|---|---|---|---|
| Every application endpoint without a token | 401 | As expected | Pass |
| Every application endpoint with an invalid token | 401 | As expected | Pass |
| Create a valid application | 201, owned by the authenticated user | As expected | Pass |
| Client-supplied `userId` in create body | Ignored; owner is the signed-in user | As expected | Pass |
| Create with optional fields omitted | Defaults applied (`Full-time`, `Applied`, etc.) | As expected | Pass |
| Create with missing or invalid fields | 400 with field-level errors | As expected | Pass |
| Interview date before application date (create) | 400 | As expected | Pass |
| List applications with pagination metadata | Only own records; `meta` present | As expected | Pass |
| Search company and position, case-insensitive | Matching records only | As expected | Pass |
| Search text with regex characters (`.*`) | Treated literally; does not match everything | As expected | Pass |
| Filter by status and job type | Only matching records | As expected | Pass |
| Sort by company ascending and descending | Correct order | As expected | Pass |
| Paginate results | Correct page contents | As expected | Pass |
| Invalid query parameters (bad sort field, limit over 50) | 400 `VALIDATION_ERROR` | As expected | Pass |
| Get one of own applications | 200 | As expected | Pass |
| Get with malformed MongoDB ID | 400 | As expected | Pass |
| Get a nonexistent ID | 404 "Application not found" | As expected | Pass |
| Update keeps unchanged fields | Only provided fields change | As expected | Pass |
| Update with empty body | 400 | As expected | Pass |
| Update with invalid status | 400 | As expected | Pass |
| Update making interview earlier than application date | 400 | As expected | Pass |
| Delete then read the same ID | Second read returns 404 | As expected | Pass |
| Delete an already-deleted ID | 404 | As expected | Pass |
| User A reads, updates, or deletes User B's application | 404 each time; record unchanged | As expected | Pass |
| User A's list excludes User B's records | Only own records | As expected | Pass |

### 3.3 Backend: dashboard (`server/tests/dashboard.test.js`, 7 tests)

| Test Case | Expected Result | Actual Result | Status |
|---|---|---|---|
| Stats without token | 401 | As expected | Pass |
| Counts per status for the signed-in user only | Correct totals, active count, per-status counts | As expected | Pass |
| Zero counts for a user with no applications | All zero, empty lists | As expected | Pass |
| Upcoming interviews: next 7 days, excluding Rejected and Withdrawn | Only qualifying interviews, soonest first | As expected | Pass |
| Recent applications | Five most recent, newest first | As expected | Pass |
| **Weekly activity counts every application in the last 8 weeks** | Total equals 55 for 55 applications | **Failed before fix** (field missing). **Pass after fix** | Pass (after fix, BUG-1) |
| Weekly activity excludes applications older than 8 weeks | Total 0; overall total still counts it | **Failed before fix** (field missing). **Pass after fix** | Pass (after fix, BUG-1) |

### 3.4 Backend: security (`server/tests/security.test.js`, 15 tests)

| Test Case | Expected Result | Actual Result | Status |
|---|---|---|---|
| CORS allows configured client origin with credentials | Matching origin and `Allow-Credentials: true` | As expected | Pass |
| CORS does not grant another origin access | No matching origin header, no wildcard | As expected | Pass |
| Helmet headers present; no `X-Powered-By` | `nosniff` present, header removed | As expected | Pass |
| Operator object as login email (`{"$ne": null}`) | 400 | As expected | Pass |
| Operator object as password | 400 | As expected | Pass |
| Operator object in status filter (`status[$ne]`) | 400 | As expected | Pass |
| Operator object in update body (also `userId`) | 400 | As expected | Pass |
| Unsigned JWT claiming `alg: none` | 401 `INVALID_TOKEN` | As expected | Pass |
| Validly signed token with non-ObjectId subject | 401 | As expected | Pass |
| Body over 100 kB | 413 `PAYLOAD_TOO_LARGE` | As expected | Pass |
| Error responses contain no stack or internal paths | No `stack`, no `node_modules`, no file paths | As expected | Pass |
| Unknown route response shape | 404 `NOT_FOUND`, no stack | As expected | Pass |
| No response includes a password hash | No `$2a$`/`$2b$` strings, no `password` field | As expected | Pass |
| **Password over 72 bytes but under 72 characters** | 400 on register | **Failed before fix** (201 returned). **Pass after fix** | Pass (after fix, BUG-2) |
| Password over 72 characters | 400 | As expected | Pass |

### 3.5 Frontend: unit tests (`src/utils/*.test.js`, 33 tests)

| Test Case | Expected Result | Actual Result | Status |
|---|---|---|---|
| Login validation: required fields, bad email, valid input | Correct messages; empty result when valid | As expected | Pass |
| Register validation: complete form, password rules, confirmation match, name range | Matches the server's rules | As expected | Pass |
| Register password limit is in bytes (82-byte password rejected) | "too long" message | As expected after the fix. This test was written with the fix, so it was not observed failing first. | Pass (after fix, BUG-2) |
| Application validation: minimal valid, required fields, salary, interview before application, job type and status, job link scheme | Correct errors for each rule | As expected | Pass |
| `isHttpUrl`: https, http, ftp, bare domain, empty | Only http/https accepted | As expected | Pass |
| `toPayload`: trims, salary to number or null, ISO dates, null clears interview | Matches API contract | As expected | Pass |
| `toFormValues`: missing optional fields become empty strings | No `undefined`/`null` in inputs | As expected | Pass |
| `toApiError`: no response, timeout, 4xx message, field errors, 5xx hidden, 503 friendly | Friendly, safe messages | As expected | Pass |
| `toActivityBuckets`: order, labels, empty input | Correct chart rows | As expected | Pass |

### 3.6 Frontend: component tests (16 tests)

| Test Case | Expected Result | Actual Result | Status |
|---|---|---|---|
| ProtectedRoute: authenticated user sees content | Content shown | As expected | Pass |
| ProtectedRoute: anonymous visitor | Redirected to login, no content | As expected | Pass |
| ProtectedRoute: session check in progress | Spinner; no content leaked | As expected | Pass |
| ConfirmationModal: closed renders nothing | Nothing rendered | As expected | Pass |
| ConfirmationModal: labelled by title; Cancel focused first | Focus on Cancel (prevents accidental delete on Enter) | As expected | Pass |
| ConfirmationModal: confirm calls only `onConfirm` | Single call | As expected | Pass |
| ConfirmationModal: Escape and Cancel close | Handlers called | As expected | Pass |
| ConfirmationModal: Escape blocked while loading | No close | As expected | Pass |
| ConfirmationModal: Tab/Shift+Tab stay inside dialog | Focus wraps inside | **Failed before fix** (focus escaped). **Pass after fix** | Pass (after fix, BUG-3) |
| LoginPage: empty submit shows messages, no API call | No request sent | As expected | Pass |
| LoginPage: invalid credentials shows server message | "Invalid email or password" | As expected | Pass |
| LoginPage: server unreachable shows network message | "Cannot reach the server…" | As expected | Pass |
| LoginPage: fresh visit shows no error | No alert role | As expected | Pass |
| DashboardPage: loading state | "Loading your dashboard…" | As expected | Pass |
| DashboardPage: no applications shows empty activity, no footnote | Empty state | As expected | Pass |
| DashboardPage: server 500 shows safe message with retry; retry recovers | No internal text shown; retry loads data | As expected | Pass |

### 3.7 Browser: end-to-end workflows (`qa/browser/run_e2e.py`, 18 checks)

| Test Case | Expected Result | Actual Result | Status |
|---|---|---|---|
| 1. Register new user via UI | Dashboard shown | As expected | Pass |
| 2. Session cookie is HttpOnly and hidden from `document.cookie` | Cookie HttpOnly; JS cannot read it | As expected | Pass |
| 3. Duplicate registration | Conflict message shown | As expected | Pass |
| 4. Invalid login | "Invalid email or password" | As expected | Pass |
| 5. Valid login | Dashboard shown | As expected | Pass |
| 6. Create application (invalid URL first, then valid) | Field error, then saved and details shown | As expected | Pass |
| 7. Record stored for the signed-in user (API check) | One record owned by user | As expected | Pass |
| 8. List: search, no-match, clear, status filter, sort | Filters and clear behave | As expected | Pass |
| 9. Edit and change status to Interview | Details show new status | As expected | Pass |
| 10. Dashboard reflects change (API check) | Interview count 1, total 1 | As expected | Pass |
| 11. Refresh keeps session and data | Still logged in | As expected | Pass |
| 12. Logout, redirect, re-login shows saved data | Cookie removed; data persists | As expected | Pass |
| 13. Second user cannot read, update, or delete first user's data | 404 each; UI shows "Application not found" | As expected | Pass |
| 14. Expired session returns to login with notice | "Your session has expired…" | As expected | Pass |
| 15. Slow server shows timeout message | "The server took too long to respond…" | As expected | Pass |
| 16. Backend down shows network message | "Cannot reach the server…" | As expected | Pass |
| 17. Data survives backend restart | Same record after restart | As expected | Pass |
| 18. Delete with confirmation | Record removed; 404 afterwards | As expected | Pass |

### 3.8 Browser: UI quality (`qa/browser/ui_qa.py`, 14 checks)

| Test Case | Expected Result | Actual Result | Status |
|---|---|---|---|
| Q1. Anonymous visit to protected page | Redirect to login | As expected | Pass |
| Q2. Unknown route | Not-found content | As expected | Pass |
| Q3. Login as user with 55 applications | Dashboard | As expected | Pass |
| Q4. Dashboard activity counts all 55 applications | Label "55 applications across the last 8 weeks" | As expected (after fix). Before fix the chart used a sample of 50 | Pass (after fix, BUG-1) |
| Q5. Pagination across 55 records | "Page 1 of 6", Next/Previous work, URL `page` param updates | As expected | Pass |
| Q6. Search with no results, then clear | No-match message, then records return | As expected | Pass |
| Q7. Search input limit | Stops at 100 characters | As expected | Pass |
| Q8. Edit form blocks interview before application date | Error shown, no navigation | As expected | Pass |
| Q9. Add form required fields | Errors shown, no submit | As expected | Pass |
| Q10. No horizontal scrolling, 375px and 1280px | Overflow 0 on dashboard, list, add, details | As expected (8 layouts) | Pass |
| Q11. Mobile drawer navigates to Profile | Profile URL | As expected | Pass |
| Q12. Profile shows account; logout returns to login | Email shown; login page | As expected | Pass |
| Q13. Brand-new user empty state | "No applications yet" | As expected | Pass |
| Q14. Deep links to protected pages after logout | Redirect to login | As expected | Pass |

### 3.9 Static and configuration checks

| Test Case | Expected Result | Actual Result | Status |
|---|---|---|---|
| Production build (client) | Builds without errors | Built successfully | Pass |
| Backend starts with invalid config (JWT_SECRET too short) | Clear error naming the variable | "JWT_SECRET must be at least 32 characters long" | Pass |
| Unused npm dependencies (server) | None | depcheck: none | Pass |
| Unused npm dependencies (client) | None | depcheck reports `tailwindcss`, which is used by `index.css` (`@import "tailwindcss"`). False positive. | Pass (false positive) |
| Unused imports (client and server) | None | Scan: none (one scan hit was a side-effect import, a false positive) | Pass |
| Client and server status and job type lists match | Identical | Identical (checked manually) | Pass |
| Dashboard and list query plans use an index | No `COLLSCAN` | Index used for list, upcoming interviews, and weekly aggregation | Pass |
| Guest pages (login, register) at 375px | No horizontal overflow | 0 px overflow on both | Pass |
| Page-level JavaScript errors during browser runs | None | "Uncaught page errors: none" in both browser suites | Pass |

## 4. Bugs discovered and fixed

| ID | Area | Description | Found by | Fix |
|---|---|---|---|---|
| BUG-1 | Dashboard data accuracy (backend + frontend) | The activity chart was built in the browser from the 50 most recent applications. Any user with more than 50 applications saw undercounted weeks. The footnote disclosed the sample, but the numbers were still wrong. | Code review, then two failing backend tests (fields missing) and browser check Q4 | Backend now counts weekly activity with a MongoDB aggregation over every application in the last 8 weeks and returns zero-filled buckets in `/api/dashboard/stats`. The client makes one request and no longer samples. Footnote updated. |
| BUG-2 | Password validation (backend + frontend) | The 72-limit counted characters, but bcrypt only uses the first 72 bytes. A password with 40 `ñ` characters (80 bytes) was accepted and its last 8 bytes were silently ignored. | Failing security test (register returned 201) | Server validator checks UTF-8 bytes on register and login. Client validator uses the same byte rule, with a clear message. |
| BUG-3 | Accessibility of destructive dialog (frontend) | The delete confirmation moved focus to Cancel, but Tab could move focus to the page behind it. | Failing component test | Focus trap added: Tab and Shift+Tab stay inside the dialog. Escape still closes it when not loading. |

### Test-authoring mistakes (not product bugs)

These failures came from my own test code, were corrected, and did not change the application:

- A test treated `Freelance` as an invalid job type. It is valid; the test now uses `Sabbatical`.
- Labels include a required-field asterisk, so exact label text did not match. Tests now use anchored patterns.
- A timeout check waited for a heading that only appears after the dashboard finishes loading, so it timed out first. It now waits for the URL.
- An email locator matched two elements (header and details list). It now targets the details entry.
- A profile step used `/dashboard`, which is not a route (the dashboard is `/`).

## 5. Security review

| Area | Finding | Status |
|---|---|---|
| Password hashing | bcrypt, cost 12 in production (10–14 allowed). Hashes verified in MongoDB (11 of 11). Login runs a dummy hash for unknown emails to limit timing differences. | OK |
| Password length | Byte-length bug fixed (BUG-2). | Fixed |
| JWT verification | HS256 pinned; `alg: none` rejected; signature and expiry verified; subject must be a valid ObjectId; user is reloaded on each request. Secret must be at least 32 characters. | OK |
| Session cookie | HttpOnly, SameSite=Lax (dev) or None+Secure (production), path `/api`, lifetime equals token lifetime. Not readable by JavaScript (verified in browser). | OK |
| Authorization | Every query filters by `userId`. Cross-user read, update, and delete return 404. Client-supplied `userId` ignored. | OK |
| Input validation | Zod on every body, query, and param. Operator objects (`$ne`, `$gt`) rejected by the validators (tested). Search is regex-escaped. Sort fields are whitelisted. | OK |
| MongoDB query safety | Queries are built from validated scalars. No `$where` or raw user-supplied operators. | OK |
| CORS | Single configured origin with credentials. Other origins get no matching header (verified). No wildcard with credentials. | OK |
| Sensitive exposure | Error handler returns generic 500 messages; stack traces are never returned (tested). Password field never serialized. Connection string is masked in logs. | OK |
| Headers | Helmet defaults; `X-Powered-By` removed (tested). | OK |
| Body limit | 100 kB JSON limit (413 tested). | OK |
| Environment variables | Secrets are read from `.env` (gitignored). Startup fails with a clear message when required values are missing or too short. `.env.example` contains placeholders only. | OK |
| Client storage | No token in `localStorage` or `sessionStorage`. No `dangerouslySetInnerHTML` in the client. Job links are validated to http/https on the server before storage. | OK |
| Brute-force protection | **No rate limiting on `/api/auth/login` or `/register`.** | **Open (see section 6)** |
| CSRF | Cookie-authenticated writes rely on SameSite=Lax and the CORS policy, with no CSRF token. | Open, low-to-medium risk (see section 6) |
| Account enumeration | Register returns 409 for an existing email, so the form reveals whether an account exists. Login does not (same message). | Accepted trade-off; documented |

## 6. Performance and maintainability

| Area | Finding | Action |
|---|---|---|
| Unnecessary re-renders | `AuthContext` value is memoized; hooks use stable callbacks. No profiling showed repeated renders during browser runs. | No change (avoids premature optimization) |
| Dashboard requests | Was two requests with a 50-record sample; now one request. | Improved as part of BUG-1 |
| MongoDB indexes | Existing indexes cover list, upcoming interviews, and weekly aggregation (verified with query plans). Search by regex scans only one user's records. | No new index needed at current scale |
| Duplicate code | Status and job type lists are duplicated in client and server constants. Values match today, but they can drift. | Known risk. Recommend one shared module. |
| Unused dependencies | None in the server. The client flag is a false positive. | No change |
| Unused imports | None. | No change |
| Naming | Consistent across the server (`*.controller.js`, `*.validator.js`) and client (`*Service.js`, `use*.js`, `*Page.jsx`). | No change |
| Large components | Largest page is 214 lines (`ApplicationDetailsPage.jsx`). Reasonable for the content. | No split needed yet |
| Bundle size | Production JS is about 824 kB (Recharts and other dependencies). Vite warns above 500 kB. | Known limitation; code-splitting the dashboard would help |

## 7. Test case totals

| Suite | Tests | Passed | Failed | Notes |
|---|---|---|---|---|
| Backend (Jest + Supertest) | 65 | 65 | 0 | 4 suites; 3 new failing tests written first (BUG-1, BUG-2) |
| Frontend (Vitest + RTL) | 49 | 49 | 0 | 1 new failing test written first (BUG-3); 1 earlier test corrected |
| Browser end-to-end | 18 | 18 | 0 | Final run after all fixes |
| Browser UI quality | 14 | 14 | 0 | Final run after all fixes |
| **Total** | **146** | **146** | **0** | |

Failures seen during development were resolved as described in section 4 and the test-authoring list. Each failing test shown above was executed before the fix and again after it.

## 8. Known limitations

- **Rate limiting is absent** on login and register. Brute-force attempts are not slowed down by the server. Recommended: `express-rate-limit` on `/api/auth`, for example 20 attempts per 15 minutes per IP, with the limit disabled only for the test environment.
- **No CSRF token.** Protection relies on SameSite=Lax cookies and the single allowed origin. Adding a CSRF token is recommended before any cross-site deployment.
- **JWT cannot be revoked server-side.** Logout clears the cookie, but a copied token stays valid until it expires (default 1 day).
- **Registration reveals existing accounts** (409 on duplicate email). This is common practice but should be a conscious choice.
- **Activity weeks are UTC.** A user in India (UTC+5:30) may see applications made just after local midnight counted in the previous week. The footnote says "UTC".
- **Status and job type lists are duplicated** between client and server.
- **Browser checks are scripts, not CI.** They must be started manually with the stack running (see `qa/browser/`).
- **No automated frontend tests for the add, edit, and details forms.** These are covered only by the browser checks.
- **Production npm audit advisories** from Part 2 remain. Fixing them needs major upgrades (mongoose 9, bcrypt 6, zod 4), which were out of scope.
- **Bundle size** warning (see section 6).

## 9. Manual verification still required

These could not be executed in this environment and must be checked by a person:

1. **Production HTTPS cookies:** `Secure` and `SameSite=None` only work over HTTPS. Verify login on a real HTTPS deployment.
2. **MongoDB Atlas:** only a local `mongod` was used. Verify connection, indexes, and the `$dateTrunc` aggregation (MongoDB 5.0+) on the target cluster.
3. **Real token expiry:** a full 24-hour session was not waited for. The expired-session behavior was verified by clearing the cookie, and expired tokens were verified with unit tests.
4. **Browsers:** only Chromium was tested. Check Firefox and Safari, especially cookie behavior and date inputs.
5. **Real devices:** layout was checked by measuring overflow at 375px and 1280px, not on phones. Check touch targets and the mobile drawer on real devices.
6. **Screen readers:** check the dialog and form error announcements with NVDA or VoiceOver.
7. **Visual design:** check spacing, colors, and the chart appearance by eye. Automated checks cover structure and overflow only.
8. **Loading states on slow networks:** the spinner and loading text are covered by unit tests and a timeout check, but not visually on a throttled connection.
9. **Data volume:** tests used up to 55 applications per user. Check performance with thousands.
10. **Email and password reset:** not implemented, so not tested.
