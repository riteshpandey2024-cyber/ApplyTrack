import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

// Name of the HttpOnly cookie that carries the session token. JavaScript in the page cannot read it.
export const SESSION_COOKIE = 'applytrack_session';

const isProduction = env.NODE_ENV === 'production';

// Cookie lifetime follows the token expiry so the browser drops it when the token stops working.
const cookieOptions = (token) => {
  const { exp } = jwt.decode(token);
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/api',
    maxAge: Math.max(exp * 1000 - Date.now(), 0),
  };
};

export const setSessionCookie = (res, token) => {
  res.cookie(SESSION_COOKIE, token, cookieOptions(token));
};

export const clearSessionCookie = (res) => {
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/api',
  });
};
