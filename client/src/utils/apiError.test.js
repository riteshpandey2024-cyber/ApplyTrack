import { describe, expect, it } from 'vitest';
import { toApiError } from './apiError';

describe('toApiError', () => {
  it('explains a connection failure when there is no response', () => {
    expect(toApiError({ message: 'Network Error' }).message).toBe(
      'Cannot reach the server. Check your connection and try again.'
    );
  });

  it('distinguishes a timeout from a connection failure', () => {
    expect(toApiError({ code: 'ECONNABORTED' }).message).toBe('The server took too long to respond. Please try again.');
  });

  it('shows the server message for client errors', () => {
    const error = toApiError({
      response: { status: 401, data: { success: false, code: 'UNAUTHORIZED', message: 'Invalid email or password' } },
    });
    expect(error).toEqual({ message: 'Invalid email or password', status: 401, code: 'UNAUTHORIZED', fieldErrors: {} });
  });

  it('maps field errors and keeps only the first message per field', () => {
    const error = toApiError({
      response: {
        status: 400,
        data: {
          code: 'VALIDATION_ERROR',
          message: 'Validation failed',
          errors: [
            { field: 'email', message: 'Enter a valid email' },
            { field: 'email', message: 'Second message' },
            { field: 'password', message: 'Too short' },
          ],
        },
      },
    });
    expect(error.fieldErrors).toEqual({ email: 'Enter a valid email', password: 'Too short' });
  });

  it('never shows raw server text for 5xx responses', () => {
    const error = toApiError({
      response: { status: 500, data: { message: 'E11000 duplicate key error collection: applytrack.users' } },
    });
    expect(error.message).toBe('Something went wrong on our side. Please try again.');
    expect(error.message).not.toMatch(/E11000|applytrack/);
  });

  it('gives a friendly message for a 503 from an unavailable database', () => {
    const error = toApiError({ response: { status: 503, data: { message: 'connect ECONNREFUSED 127.0.0.1:27017' } } });
    expect(error.message).toBe('The service is temporarily unavailable. Please try again shortly.');
  });
});
