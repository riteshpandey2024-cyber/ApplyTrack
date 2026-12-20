import { AlertCircle } from 'lucide-react';
import { cn } from '../../utils/classNames';
import Button from './Button';

export default function ErrorMessage({ title = 'Something went wrong', message, onRetry, className }) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-800 sm:flex-row sm:items-center sm:justify-between',
        className
      )}
    >
      <div className="flex gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-medium">{title}</p>
          {message && <p className="mt-0.5 text-sm text-rose-700">{message}</p>}
        </div>
      </div>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry} className="self-start sm:self-auto">
          Try again
        </Button>
      )}
    </div>
  );
}
