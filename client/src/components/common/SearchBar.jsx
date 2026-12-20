import { Search } from 'lucide-react';
import { cn, inputClass } from '../../utils/classNames';

export default function SearchBar({
  id = 'search',
  label = 'Search applications',
  value,
  onChange,
  onSubmit,
  placeholder = 'Search company or position',
  className,
}) {
  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit?.(value);
  };

  return (
    <form role="search" onSubmit={handleSubmit} className={cn('relative', className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
      <input
        id={id}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        // Matches the API limit (100 characters) so long searches are stopped before a request is sent.
        maxLength={100}
        className={cn(inputClass(false), 'pl-9')}
      />
    </form>
  );
}
