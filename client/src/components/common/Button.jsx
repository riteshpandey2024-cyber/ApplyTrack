import { Loader2 } from 'lucide-react';
import { buttonClass } from '../../utils/classNames';

export default function Button({
  variant = 'primary',
  loading = false,
  icon: Icon,
  type = 'button',
  disabled = false,
  className,
  children,
  ...props
}) {
  return (
    <button
      type={type}
      className={buttonClass(variant, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        Icon && <Icon className="h-4 w-4" aria-hidden="true" />
      )}
      {children}
    </button>
  );
}
