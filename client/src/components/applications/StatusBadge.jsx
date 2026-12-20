import { cn } from '../../utils/classNames';
import { STATUS_STYLES } from '../../utils/constants';

export default function StatusBadge({ status, className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        STATUS_STYLES[status] ?? 'bg-slate-100 text-slate-700 ring-slate-500/20',
        className
      )}
    >
      {status}
    </span>
  );
}
