const DAY_IN_MS = 24 * 60 * 60 * 1000;
const LOCALE = 'en-IN';

const dateFormatter = new Intl.DateTimeFormat(LOCALE, { day: '2-digit', month: 'short', year: 'numeric' });
const dateTimeFormatter = new Intl.DateTimeFormat(LOCALE, {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});
const shortDateFormatter = new Intl.DateTimeFormat(LOCALE, { day: '2-digit', month: 'short' });
const numberFormatter = new Intl.NumberFormat(LOCALE);
const relativeDayFormatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

const pad = (value) => String(value).padStart(2, '0');

export const formatDate = (value) => (value ? dateFormatter.format(new Date(value)) : '—');

export const formatDateTime = (value) => (value ? dateTimeFormatter.format(new Date(value)) : '—');

export const formatShortDate = (value) => shortDateFormatter.format(new Date(value));

export const formatSalary = (value) =>
  value === null || value === undefined ? '—' : numberFormatter.format(value);

// "tomorrow", "in 3 days", "3 days ago"
export const formatRelativeDay = (value) => {
  const days = Math.round((new Date(value).getTime() - Date.now()) / DAY_IN_MS);
  return relativeDayFormatter.format(days, 'day');
};

// Local calendar date as YYYY-MM-DD, for <input type="date">.
export const toDateInputValue = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

// Local date and time as YYYY-MM-DDTHH:mm, for <input type="datetime-local">.
export const toDateTimeInputValue = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return `${toDateInputValue(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const getInitials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || '?';
