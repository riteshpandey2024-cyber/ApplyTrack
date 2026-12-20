import axios from 'axios';

// Fired when a request made during an active session returns 401. The auth context listens for it.
export const AUTH_EXPIRED_EVENT = 'applytrack:auth-expired';

// These endpoints return 401 as a normal answer (not logged in, or bad credentials), so they must not
// trigger the "session expired" flow.
const NON_SESSION_PATHS = ['/auth/login', '/auth/register', '/auth/me', '/auth/logout'];

// Single Axios instance for the whole app. Every service module imports this, so the base URL,
// timeout and credential handling are defined in one place.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
  // The session token lives in an HttpOnly cookie. withCredentials makes the browser send it,
  // and store it from Set-Cookie, on cross-origin requests (for example http://localhost:5173 -> :5000).
  withCredentials: true,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const path = error.config?.url || '';
    const isSessionRequest = !NON_SESSION_PATHS.some((known) => path.startsWith(known));

    if (error.response?.status === 401 && isSessionRequest) {
      window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  }
);

export default api;
