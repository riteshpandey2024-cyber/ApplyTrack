# Code0 Usage Report: ApplyTrack

## Introduction

This report documents five development activities for ApplyTrack, a MERN job-application tracker, in which the Code0 VS Code extension was used as a development assistant. Code0 supplied suggestions for structure, code, and debugging. All implementation decisions, code review, testing, and final verification were performed by the developer.

Each activity follows the same structure: objective, requirement, Code0 usage, prompt, assistance received, changes made, independent verification, and outcome.

Items in square brackets, such as **[PLACEHOLDER: ...]**, are details that must be supplied from the developer's own Code0 session history or evidence before submission. They have not been filled in on purpose.

> **Source note.** The verification evidence in this report comes from the project's own test artifacts (`TESTING.md`, the server and client test suites, and the browser QA scripts in `qa/browser/`). Those results are real and reproducible. The record of *which* prompts and suggestions came from Code0 is not available to the author of this draft and must come from the developer.

---

## Activity 1: Project understanding and architecture

**Objective.** Establish a clear project structure and confirm that it meets the ApplyTrack requirements before implementation.

**Problem or requirement.** The project needed a maintainable MERN layout with separate server and client applications, a consistent API contract, and clear module boundaries (authentication, applications, dashboard).

**How Code0 was used.** [PLACEHOLDER: Describe how Code0 was used to read the project, for example to summarize the folder structure, list modules, or propose a layout. State whether Code0 was used at all for this activity.]

**Example prompt given to Code0.** [PLACEHOLDER: Paste the exact prompt text from the Code0 session, with date and time. If none was used, write "No Code0 prompt was used for this activity."]

**Assistance or suggestion received.** [PLACEHOLDER: Summarize what Code0 returned, and attach the relevant output or a screenshot reference if one exists.]

**Changes implemented.**
- Two-application layout: `server/` (Express, Mongoose) and `client/` (React, Vite).
- Server modules organized by responsibility: `config`, `models`, `controllers`, `routes`, `middleware`, `validators`, `utils`, `tests`.
- Client modules organized by responsibility: `pages`, `components` (grouped by feature), `hooks`, `services`, `context`, `utils`.

[PLACEHOLDER: Confirm which of these structural decisions came from Code0 suggestions and which were made independently.]

**Independent verification performed.**
- Reviewed the directory tree against the stated requirements.
- Checked that every API path used by the client (`/auth/*`, `/applications`, `/dashboard/stats`) matches a server route. This was checked by search, and no mismatch was found.
- Confirmed that environment variable names match between code, `.env.example`, and documentation after the rename to `MONGODB_URI` and `CLIENT_URL`.

**Final outcome.** A two-application structure with consistent naming, verified against the requirements. The client and server build independently, and the API contract matches the client's calls.

---

## Activity 2: Backend API development

**Objective.** Build a secured Express API with authentication, application CRUD, and dashboard endpoints.

**Problem or requirement.** Endpoints for registration, login, logout, the current user, applications (create, list, read, update, delete), and dashboard statistics. Requests must be validated, errors must be consistent, and each user must see only their own data.

**How Code0 was used.** [PLACEHOLDER: Describe the Code0 assistance, for example route scaffolding, controller drafts, or middleware suggestions. Note which files were generated or edited with Code0 and which were written by hand.]

**Example prompt given to Code0.** [PLACEHOLDER: Paste the exact prompt.]

**Assistance or suggestion received.** [PLACEHOLDER: Record the suggestions received and whether they were accepted, modified, or rejected.]

**Changes implemented.**
- Routes: `auth.routes.js`, `application.routes.js`, `dashboard.routes.js`, mounted under `/api`.
- Controllers: `auth.controller.js`, `application.controller.js`, `dashboard.controller.js`.
- Authentication middleware (`auth.middleware.js`) reads a HttpOnly session cookie, with a Bearer header accepted as a fallback for API clients. Token errors map to `TOKEN_EXPIRED` or `INVALID_TOKEN`.
- Central error handler that returns a consistent envelope (`success`, `code`, `message`, `errors`) and hides internal details.
- Every application query is filtered by the authenticated user's ID. Cross-user access returns 404.
- Logout endpoint that clears the session cookie.

**Independent verification performed.**
- Automated backend tests (Jest and Supertest), run against an isolated in-memory MongoDB: **65 tests, all passing**. These cover authentication, CRUD, cross-user isolation, dashboard, and security behavior.
- HTTP status codes checked for each case: 201 on create, 200 on read, 400 on validation, 401 on missing or invalid token, 404 on missing or foreign records, 409 on duplicate email, 413 on oversized bodies.
- Operator-injection requests (for example `{"$ne": null}` as a login email) return 400.
- Requests with an `alg: none` token return 401.

**Final outcome.** A tested API where each endpoint returns the documented status codes and response shape. Cross-user access is blocked in every tested path.

---

## Activity 3: Database integration

**Objective.** Model application data in MongoDB and make persistence reliable and validated.

**Problem or requirement.** Schemas for users and job applications with field-level validation, indexes that support the list, dashboard, and search queries, and correct handling of database errors.

**How Code0 was used.** [PLACEHOLDER: Describe the Code0 assistance with schemas, index design, or error mapping.]

**Example prompt given to Code0.** [PLACEHOLDER: Paste the exact prompt.]

**Assistance or suggestion received.** [PLACEHOLDER: Record the suggestions received.]

**Changes implemented.**
- `User` schema: name (2–80 characters), unique lowercase email, bcrypt-hashed password with `select: false`, and a `toJSON` transform that removes the password and internal version field.
- `JobApplication` schema: owner reference, required company and position, enumerated status and job type, optional salary (minimum 0), interview date, job link, and length-limited notes and description.
- Indexes: `{userId, applicationDate}`, `{userId, company}` with case-insensitive collation, `{userId, status}`, and `{userId, interviewDate}`.
- Dashboard weekly activity moved to a MongoDB aggregation (`$dateTrunc` by week) over every application. Previously the client sampled the 50 most recent records. Fixed as part of Activity 5.
- Database error mapping: duplicate key errors map to 409, network failures to 503, and the connection string is masked in logs.

**Independent verification performed.**
- Checked stored documents directly in MongoDB: 11 of 11 user passwords stored as bcrypt hashes, and no application documents referencing a missing user (orphans).
- Checked query plans for the list query, the upcoming-interviews query, and the weekly aggregation. All three use an index, with no collection scans.
- Verified persistence across a restart: a record created through the UI was still present after the API process was stopped and started again (end-to-end check 17).
- Field validation checked by unit tests, for example the interview-before-application rule and the status and job type enums.

**Final outcome.** Schemas enforce the stated rules, indexes match the query patterns, and data persists across restarts. Passwords are never stored in plain text.

---

## Activity 4: React component development

**Objective.** Build the user interface for authentication, dashboard, application list, forms, and details, connected to the API.

**Problem or requirement.** Reusable components, forms with client-side validation that matches the server, a dashboard with charts, protected routes, and responsive layouts for phones and desktops.

**How Code0 was used.** [PLACEHOLDER: Describe the Code0 assistance with components, forms, or the dashboard. Name the components that were generated or significantly changed.]

**Example prompt given to Code0.** [PLACEHOLDER: Paste the exact prompt.]

**Assistance or suggestion received.** [PLACEHOLDER: Record the suggestions received.]

**Changes implemented.**
- Reusable components: `Button`, `FormField`, `SearchBar`, `Pagination`, `ConfirmationModal`, `EmptyState`, `ErrorMessage`, `LoadingSpinner`, `PasswordInput`.
- Feature components: `ApplicationForm`, `ApplicationTable` (desktop) and `ApplicationCardList` (mobile), `StatCard`, `StatusDistributionChart`, `ActivityChart`, `UpcomingInterviews`, `RecentApplications`.
- Pages: login, register, dashboard, applications list (filters held in the URL), add, edit, details, profile.
- Route guards: `ProtectedRoute` (waits for session check, then redirects) and `GuestRoute`.
- Services: a single Axios instance (`api.js`) with credentials enabled, a timeout, and an event for expired sessions. Feature services (`authService`, `applicationService`, `dashboardService`) call it.
- Friendly error messages through a single error normalizer (`toApiError`) that never shows raw server text.

**Independent verification performed.**
- **UI workflow tests:** 14 browser checks covering pagination across 55 records, empty and no-match states, edit-form validation, the add-form required fields, navigation, the mobile drawer, and logout. **All 14 passed.**
- **Workflow tests:** 18 end-to-end checks covering the full user journey, from registration through deletion, with data verified in MongoDB. **All 18 passed.**
- **Responsive layouts:** page width was measured at 375px and 1280px on the dashboard, list, add, and details pages, plus the login and register pages at 375px. Horizontal overflow was 0 px in every case.
- **API data rendering:** the dashboard counts were checked against the API response and the chart label (55 applications across 8 weeks).
- **Component tests:** 16 React Testing Library tests for the route guard, modal, login page, and dashboard states, **all passing**.

**Final outcome.** A connected, responsive interface whose forms, error states, and data rendering pass the browser and component tests. Visual design was not reviewed by a person and remains a manual check.

---

## Activity 5: Debugging, refactoring and testing

**Objective.** Find and fix defects, improve error handling, and build an automated test base.

**Problem or requirement.** The project needed a systematic quality audit: confirm behavior rather than assume it, fix real defects, and document the results.

**How Code0 was used.** [PLACEHOLDER: Describe how Code0 was used for bug identification, fix suggestions, refactoring, or test writing. Be specific about which bugs, if any, were first identified by Code0.]

**Example prompt given to Code0.** [PLACEHOLDER: Paste the exact prompt, for example a debugging prompt with the error message.]

**Assistance or suggestion received.** [PLACEHOLDER: Record the suggestions received and whether each was accepted, modified, or rejected.]

**Defects found and fixed.** Each defect was reproduced with a failing test before the fix, and the test was then run again after the fix.

| ID | Defect | How it was found | Fix |
|---|---|---|---|
| BUG-1 | Dashboard activity chart counted a sample of 50 applications, which undercounts for heavier users | Code review, then backend tests that failed (field missing) | Server-side aggregation over all applications; client makes one request |
| BUG-2 | Password length limit counted characters, but bcrypt uses 72 bytes, so multi-byte passwords were silently truncated | Security test that failed (registration returned 201) | Byte-length check on server (register and login) and client |
| BUG-3 | Keyboard focus could leave the delete confirmation dialog | Component test that failed (focus reached the page behind the dialog) | Focus trap for Tab and Shift+Tab |

[PLACEHOLDER: For each of BUG-1 to BUG-3, state whether Code0 identified the defect, suggested the fix, or neither.]

**Refactoring and error handling.**
- The duplicated `toApiError` logic was consolidated into one utility used by all forms and pages.
- Server error handler returns a fixed envelope, and 5xx responses never expose internal messages.
- [PLACEHOLDER: List any other refactors, and state whether Code0 suggested them.]

**Test development.** 146 tests across three suites: 65 backend (Jest and Supertest), 49 frontend (Vitest and Testing Library), and 32 browser checks (Playwright). Test-writing mistakes made during development (for example, a wrong expected value and a locator matching two elements) were corrected in the tests, not in the application. These are listed in `TESTING.md`.

[PLACEHOLDER: State whether any tests were drafted with Code0, and which ones.]

**Independent verification performed.**
- Reproduced each defect before the fix, using the failing test.
- Reviewed each proposed change before applying it. [PLACEHOLDER: Confirm this matches the developer's practice, and describe any change that was rejected.]
- Ran the full automated suites: all 146 tests passing at the final run.
- Re-ran both browser suites after the last change: 18 of 18 and 14 of 14 passing, with no uncaught page errors.

**Final outcome.** Three defects fixed and verified. The automated suites and browser checks pass on the final code. The remaining issues are listed in `TESTING.md`, section 8.

---

## Summary

| Activity | Code0 role | Verification basis |
|---|---|---|
| 1. Architecture | [PLACEHOLDER] | Requirement review, path and env-name consistency check |
| 2. Backend API | [PLACEHOLDER] | 65 backend tests, status-code checks, cross-user tests |
| 3. Database | [PLACEHOLDER] | Stored-document check, query plans, restart persistence |
| 4. React components | [PLACEHOLDER] | 14 UI and 18 workflow browser checks, 16 component tests, layout measurements |
| 5. Debugging and testing | [PLACEHOLDER] | 3 defects reproduced and fixed, 146 tests passing |

## Information required before submission

1. The Code0 session history or export for each activity, with dates.
2. The exact prompts used, copied from Code0.
3. For each prompt, the output and the code changes it led to, including any rejected suggestions.
4. Which files were created or edited with Code0, and which were written by hand.
5. Any screenshots of the Code0 panel, if the submission requires them.
6. Confirmation of which architectural and debugging decisions were the developer's own.

Do not submit this document with placeholders still in place.
