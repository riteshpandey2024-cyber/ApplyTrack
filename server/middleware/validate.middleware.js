import { ApiError } from '../utils/ApiError.js';

// Validates request sources ('body', 'query', 'params') against Zod schemas.
// Parsed values are stored on req.validated, and unknown fields are stripped.
export const validate = (schemas) => (req, res, next) => {
  const validated = {};
  const issues = [];

  for (const [source, schema] of Object.entries(schemas)) {
    const result = schema.safeParse(req[source]);

    if (result.success) {
      validated[source] = result.data;
    } else {
      for (const issue of result.error.issues) {
        issues.push({
          field: issue.path.length > 0 ? issue.path.join('.') : source,
          message: issue.message,
        });
      }
    }
  }

  if (issues.length > 0) {
    return next(new ApiError(400, 'Request validation failed', 'VALIDATION_ERROR', issues));
  }

  req.validated = { ...req.validated, ...validated };
  return next();
};
