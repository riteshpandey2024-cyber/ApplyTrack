// These lists mirror the server enums in server/utils/constants.js. Keep them in sync.
export const APPLICATION_STATUSES = ['Applied', 'Assessment', 'Interview', 'Offer', 'Rejected', 'Withdrawn'];

export const JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Freelance'];

export const PAGE_SIZE = 10;

export const SORT_OPTIONS = [
  { value: 'applicationDate:desc', label: 'Newest first' },
  { value: 'applicationDate:asc', label: 'Oldest first' },
  { value: 'company:asc', label: 'Company A to Z' },
  { value: 'company:desc', label: 'Company Z to A' },
];

// Tailwind classes for each status badge. Full class names are written out so Tailwind can detect them.
export const STATUS_STYLES = {
  Applied: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  Assessment: 'bg-violet-50 text-violet-700 ring-violet-600/20',
  Interview: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  Offer: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Rejected: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  Withdrawn: 'bg-slate-100 text-slate-600 ring-slate-500/20',
};

// Hex colours for the charts. They match STATUS_STYLES.
export const STATUS_CHART_COLORS = {
  Applied: '#0ea5e9',
  Assessment: '#8b5cf6',
  Interview: '#f59e0b',
  Offer: '#10b981',
  Rejected: '#f43f5e',
  Withdrawn: '#94a3b8',
};
