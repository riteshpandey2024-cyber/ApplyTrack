export const APPLICATION_STATUSES = Object.freeze([
  'Applied',
  'Assessment',
  'Interview',
  'Offer',
  'Rejected',
  'Withdrawn',
]);

export const JOB_TYPES = Object.freeze(['Full-time', 'Part-time', 'Contract', 'Internship', 'Freelance']);

// Statuses counted as "active" on the dashboard.
export const ACTIVE_STATUSES = Object.freeze(['Applied', 'Assessment', 'Interview']);

// Statuses that never generate an upcoming interview reminder.
export const REMINDER_EXCLUDED_STATUSES = Object.freeze(['Rejected', 'Withdrawn']);

export const REMINDER_WINDOW_DAYS = 7;
// Number of weeks (including the current one) shown in the dashboard activity chart.
export const ACTIVITY_WEEKS = 8;

export const DASHBOARD_LIST_SIZE = 5;

export const SORTABLE_FIELDS = Object.freeze(['applicationDate', 'company']);
export const SORT_ORDERS = Object.freeze(['asc', 'desc']);

export const DEFAULT_PAGE_LIMIT = 10;
export const MAX_PAGE_LIMIT = 50;
export const MAX_SEARCH_LENGTH = 100;

export const PASSWORD_MIN_LENGTH = 8;
// bcrypt only uses the first 72 bytes of a password.
// bcrypt only uses the first 72 bytes of a password, so the limit is in bytes, not characters.
export const PASSWORD_MAX_BYTES = 72;

export const PASSWORD_MAX_LENGTH = 72;

export const DAY_IN_MS = 24 * 60 * 60 * 1000;
