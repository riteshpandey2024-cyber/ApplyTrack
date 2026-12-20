# ApplyTrack Client

React and Vite frontend for ApplyTrack. It talks to the Express API in `../server`.

## Setup

```bash
cd client
npm install
cp .env.example .env
npm run dev          # http://localhost:5173
```

Start the API in another terminal (`cd server && npm run dev`). In development, Vite forwards `/api` requests to `http://localhost:5000`, so no CORS setup is needed.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serve the production build locally |

## Configuration

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `/api` | API base URL. Set `http://localhost:5000/api` to call the local API directly; `/api` uses the Vite dev proxy. |

## Structure

```
src/
  components/
    common/        Button, ConfirmationModal, EmptyState, ErrorMessage, FilterDropdown,
                   FormField, LoadingSpinner, PageHeader, Pagination, PasswordInput, SearchBar
    layout/        AppLayout, AuthShell, GuestRoute, Navbar, ProtectedRoute, Sidebar, UserMenu
    dashboard/     ActivityChart, RecentApplications, StatCard, StatusDistributionChart, UpcomingInterviews
    applications/  ActionsMenu, ApplicationCardList, ApplicationFilters, ApplicationForm,
                   ApplicationTable, StatusBadge
  context/         AuthContext (session state, login, register, logout)
  hooks/           useAuth, useApplications, useApplication, useDashboard, useFetch, ...
  pages/           Login, Register, Dashboard, Applications, Add, Edit, Details, Profile, NotFound
  services/        api (Axios instance), authService, applicationService, dashboardService
  utils/           constants, validators, formatters, apiError, applicationPayload, activity
```

## Behaviour notes

- **Session storage:** the server sets the session token in an `HttpOnly` cookie (`applytrack_session`). JavaScript cannot read it, so the app never stores a token in `localStorage` or sends an `Authorization` header. Every request uses `withCredentials`, so the browser sends the cookie even when the API is on another origin.
- **Limitations:** the cookie is hidden from JavaScript, which protects it from script injection. It is still sent automatically with cross-site requests, so the server relies on `SameSite` and the single allowed `CLIENT_URL` origin. The app cannot read the expiry time, so it checks the session with `GET /api/auth/me` on each load.
- A `401` from a protected endpoint ends the session and returns the user to the login page with a notice. Login, registration, and `/auth/me` 401s are normal answers and do not trigger this.
- Logout calls `POST /api/auth/logout` so the server clears the cookie, then clears local state even if the request fails.
- Application list filters, search, sort and page are stored in the URL.
- The dashboard's activity chart uses the 50 most recent applications, because the API has no time-series endpoint.
- Profile editing is not included, because the backend does not provide it yet.
- Client-side password rules require at least one letter and one number. The server requires 8 to 72 characters.
