import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export const notFound = (req, _res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`, 'NOT_FOUND'));
};

// Converts known library errors into ApiError so every failure has the same shape.
const normalizeError = (error) => {
  if (error instanceof ApiError) {
    return error;
  }

  if (error instanceof mongoose.Error.CastError) {
    return new ApiError(400, `Invalid value for ${error.path}`, 'VALIDATION_ERROR', [
      { field: error.path, message: 'Invalid value' },
    ]);
  }

  if (error instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(error.errors).map((detail) => ({
      field: detail.path,
      message: detail.message,
    }));
    return new ApiError(400, 'Validation failed', 'VALIDATION_ERROR', errors);
  }

  if (error.code === 11000) {
    const field = Object.keys(error.keyValue || error.keyPattern || {})[0] || 'record';
    return new ApiError(409, `A record with this ${field} already exists`, 'CONFLICT', [
      { field, message: 'Already exists' },
    ]);
  }

  if (error.type === 'entity.parse.failed') {
    return new ApiError(400, 'Request body contains malformed JSON', 'VALIDATION_ERROR');
  }

  if (error.type === 'entity.too.large') {
    return new ApiError(413, 'Request body is too large', 'PAYLOAD_TOO_LARGE');
  }

  if (error.name === 'MongooseServerSelectionError' || error.name === 'MongoNetworkError') {
    return new ApiError(503, 'The database is unavailable. Please try again shortly.', 'DATABASE_UNAVAILABLE');
  }

  return new ApiError(500, 'An unexpected server error occurred', 'INTERNAL_ERROR');
};

// Central error handler. It must keep four parameters so Express recognises it.
// eslint-disable-next-line no-unused-vars
export const errorHandler = (error, req, res, next) => {
  const apiError = normalizeError(error);

  if (apiError.statusCode >= 500 && env.NODE_ENV !== 'test') {
    console.error(`[error] ${req.method} ${req.originalUrl}:`, error);
  }

  res.status(apiError.statusCode).json({
    success: false,
    code: apiError.code,
    message: apiError.message,
    errors: apiError.errors,
  });
};
