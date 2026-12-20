import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const ALGORITHM = 'HS256';

export const signToken = (userId) =>
  jwt.sign({ sub: String(userId) }, env.JWT_SECRET, {
    algorithm: ALGORITHM,
    expiresIn: env.JWT_EXPIRES_IN,
  });

// Throws TokenExpiredError or JsonWebTokenError when the token is invalid.
export const verifyToken = (token) =>
  jwt.verify(token, env.JWT_SECRET, { algorithms: [ALGORITHM] });
