import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { cn, inputClass } from '../../utils/classNames';

export default function PasswordInput({ id, name, value, onChange, hasError, autoComplete, placeholder, describedBy }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        placeholder={placeholder}
        required
        aria-invalid={hasError || undefined}
        aria-describedby={describedBy}
        className={cn(inputClass(hasError), 'pr-11')}
      />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        className="absolute inset-y-0 right-0 flex items-center rounded-r-lg px-3 text-slate-500 hover:text-slate-700"
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
}
