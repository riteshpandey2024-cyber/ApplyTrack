import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { verifyToken } from '../utils/jwt.js';
import { SESSION_COOKIE } from '../utils/session.js';

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

// Reads the token from the HttpOnly session cookie (browser clients) or from
// "Authorization: Bearer <token>" (API clients and tests). The cookie wins when both are sent.
const readToken = (req) => {
  if (req.cookies && req.cookies[SESSION_COOKIE]) {
    return req.cookies[SESSION_COOKIE];
  }

  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme === 'Bearer' && token) {
    return token;
  }
  return null;
};

export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = readToken(req);

  if (!token) {
    throw new ApiError(401, 'Authentication required. Please log in.', 'UNAUTHORIZED');
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Your session has expired. Please log in again.', 'TOKEN_EXPIRED');
    }
    throw new ApiError(401, 'Invalid authentication token', 'INVALID_TOKEN');
  }

  if (typeof payload.sub !== 'string' || !OBJECT_ID_PATTERN.test(payload.sub)) {
    throw new ApiError(401, 'Invalid authentication token', 'INVALID_TOKEN');
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new ApiError(401, 'The account for this token no longer exists', 'UNAUTHORIZED');
  }

  req.user = user;
  return next();
});
