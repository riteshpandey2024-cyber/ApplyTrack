import { z } from 'zod';
import {
  APPLICATION_STATUSES,
  DEFAULT_PAGE_LIMIT,
  JOB_TYPES,
  MAX_PAGE_LIMIT,
  MAX_SEARCH_LENGTH,
  SORTABLE_FIELDS,
  SORT_ORDERS,
} from '../utils/constants.js';

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

// Empty strings from forms or query strings are treated as "not provided".
const emptyToUndefined = (value) => (value === '' || value === null ? undefined : value);
const emptyToNull = (value) => (value === '' ? null : value);

const enumOptions = (label, values) => ({
  errorMap: () => ({ message: `${label} must be one of: ${values.join(', ')}` }),
});

const dateField = (label) =>
  z.coerce.date({ errorMap: () => ({ message: `${label} must be a valid date` }) });

const requiredText = (label, max) =>
  z
    .string({ required_error: `${label} is required`, invalid_type_error: `${label} must be text` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

const optionalText = (label, max) =>
  z
    .string({ invalid_type_error: `${label} must be text` })
    .trim()
    .max(max, `${label} must be at most ${max} characters`)
    .optional();

const isHttpUrl = (value) => {
  try {
    const { protocol } = new URL(value);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
};

const applicationFields = {
  company: requiredText('Company', 120),
  position: requiredText('Position', 120),
  location: optionalText('Location', 120),
  jobType: z.enum(JOB_TYPES, enumOptions('Job type', JOB_TYPES)).optional(),
  salary: z
    .preprocess(
      emptyToNull,
      z
        .coerce.number({ invalid_type_error: 'Salary must be a number' })
        .min(0, 'Salary cannot be negative')
        .nullable()
    )
    .optional(),
  status: z.enum(APPLICATION_STATUSES, enumOptions('Status', APPLICATION_STATUSES)).optional(),
  applicationDate: z.preprocess(emptyToUndefined, dateField('Application date').optional()).optional(),
  interviewDate: z.preprocess(emptyToNull, dateField('Interview date').nullable()).optional(),
  jobUrl: z
    .string({ invalid_type_error: 'Job URL must be text' })
    .trim()
    .max(2048, 'Job URL must be at most 2048 characters')
    .refine((value) => value === '' || isHttpUrl(value), 'Job URL must be a valid http or https URL')
    .optional(),
  description: optionalText('Description', 5000),
  notes: optionalText('Notes', 2000),
};

export const createApplicationSchema = z.object(applicationFields);

export const updateApplicationSchema = z
  .object(applicationFields)
  .partial()
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    message: 'Provide at least one field to update',
  });

export const applicationIdParamsSchema = z.object({
  id: z.string().regex(OBJECT_ID_PATTERN, 'Application id must be a valid identifier'),
});

export const listApplicationsQuerySchema = z.object({
  page: z
    .coerce.number({ invalid_type_error: 'page must be a number' })
    .int('page must be an integer')
    .min(1, 'page must be at least 1')
    .default(1),
  limit: z
    .coerce.number({ invalid_type_error: 'limit must be a number' })
    .int('limit must be an integer')
    .min(1, 'limit must be at least 1')
    .max(MAX_PAGE_LIMIT, `limit must be at most ${MAX_PAGE_LIMIT}`)
    .default(DEFAULT_PAGE_LIMIT),
  search: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .trim()
      .max(MAX_SEARCH_LENGTH, `search must be at most ${MAX_SEARCH_LENGTH} characters`)
      .optional()
  ),
  status: z.preprocess(
    emptyToUndefined,
    z.enum(APPLICATION_STATUSES, enumOptions('status', APPLICATION_STATUSES)).optional()
  ),
  jobType: z.preprocess(
    emptyToUndefined,
    z.enum(JOB_TYPES, enumOptions('jobType', JOB_TYPES)).optional()
  ),
  sortBy: z.enum(SORTABLE_FIELDS, enumOptions('sortBy', SORTABLE_FIELDS)).default('applicationDate'),
  order: z.enum(SORT_ORDERS, enumOptions('order', SORT_ORDERS)).default('desc'),
});
