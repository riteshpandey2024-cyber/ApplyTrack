import { useCallback, useEffect, useMemo, useState } from 'react';
import { AUTH_EXPIRED_EVENT } from '../services/api';
import { AuthContext } from './authContextObject';
import * as authService from '../services/authService';
import { toApiError } from '../utils/apiError';

const SESSION_EXPIRED_MESSAGE = 'Your session has expired. Please log in again.';

// status: 'loading' until the server confirms whether the session cookie is valid,
// then 'authenticated' or 'anonymous'. The browser cannot read the cookie, so every load asks the server.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading');
  const [notice, setNotice] = useState(null);

  const clearSession = useCallback(() => {
    setUser(null);
    setStatus('anonymous');
  }, []);

  // Restore the session on app load. A 401 here just means "not logged in".
  // Any other failure (for example the server is down) is shown on the login page.
  useEffect(() => {
    let active = true;

    authService
      .getCurrentUser()
      .then((currentUser) => {
        if (!active) return;
        setUser(currentUser);
        setStatus('authenticated');
      })
      .catch((error) => {
        if (!active) return;
        clearSession();
        if (error.response?.status !== 401) {
          setNotice(toApiError(error).message);
        }
      });

    return () => {
      active = false;
    };
  }, [clearSession]);

  // A protected request returned 401 during a session: the cookie has expired or was removed.
  useEffect(() => {
    const handleExpired = () => {
      clearSession();
      setNotice(SESSION_EXPIRED_MESSAGE);
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired);
  }, [clearSession]);

  const establishSession = useCallback(({ user: nextUser }) => {
    setUser(nextUser);
    setStatus('authenticated');
    setNotice(null);
    return nextUser;
  }, []);

  const login = useCallback(
    async (credentials) => establishSession(await authService.login(credentials)),
    [establishSession]
  );

  const register = useCallback(
    async (details) => establishSession(await authService.register(details)),
    [establishSession]
  );

  // The server clears the cookie. Local state is cleared even if the request fails,
  // because the user asked to leave and the session is no longer usable on this device.
  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Ignored on purpose: a failed logout request must not keep the user signed in on screen.
    } finally {
      clearSession();
      setNotice(null);
    }
  }, [clearSession]);

  const clearNotice = useCallback(() => setNotice(null), []);

  const value = useMemo(
    () => ({ user, status, notice, login, register, logout, clearNotice }),
    [user, status, notice, login, register, logout, clearNotice]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
