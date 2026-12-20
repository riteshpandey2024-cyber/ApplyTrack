import bcrypt from 'bcrypt';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { signToken } from '../utils/jwt.js';
import { clearSessionCookie, setSessionCookie } from '../utils/session.js';

// Used when the email is unknown, so login takes about the same time either way.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('timing-equalizer', env.BCRYPT_SALT_ROUNDS);

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.validated.body;

  const existingUser = await User.exists({ email });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists', 'CONFLICT', [
      { field: 'email', message: 'Already registered' },
    ]);
  }

  const user = await User.create({ name, email, password });
  const token = signToken(user._id);
  setSessionCookie(res, token);

  return sendSuccess(res, 201, 'Account created successfully', { user });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.validated.body;

  const user = await User.findOne({ email }).select('+password');
  const passwordMatches = user
    ? await user.comparePassword(password)
    : await bcrypt.compare(password, DUMMY_PASSWORD_HASH);

  if (!user || !passwordMatches) {
    throw new ApiError(401, 'Invalid email or password', 'UNAUTHORIZED');
  }

  const token = signToken(user._id);
  setSessionCookie(res, token);

  return sendSuccess(res, 200, 'Login successful', { user });
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'Current user fetched successfully', { user: req.user });
});

// Clears the session cookie. Works even when the session has already expired.
export const logout = asyncHandler(async (_req, res) => {
  clearSessionCookie(res);
  return sendSuccess(res, 200, 'Logged out successfully', null);
});
