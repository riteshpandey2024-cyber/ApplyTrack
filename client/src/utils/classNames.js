export const cn = (...classes) => classes.filter(Boolean).join(' ');

const BUTTON_BASE =
  'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60';

const BUTTON_VARIANTS = {
  primary: 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-700',
  secondary: 'border border-slate-300 bg-white text-slate-700 shadow-sm hover:bg-slate-50 hover:text-slate-900',
  danger: 'bg-rose-600 text-white shadow-sm hover:bg-rose-700',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
};

export const buttonClass = (variant = 'primary', extra) => cn(BUTTON_BASE, BUTTON_VARIANTS[variant], extra);

const INPUT_BASE =
  'block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm transition focus:outline-none focus:ring-2';

export const inputClass = (hasError) =>
  cn(
    INPUT_BASE,
    hasError
      ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
      : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20'
  );
