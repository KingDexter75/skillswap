import { useId, type ReactNode } from 'react';
import { cx } from '@/lib/format';

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  icon?: ReactNode;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
}

export const TextField = ({ label, value, onChange, error, hint, icon, type = 'text', placeholder, autoComplete }: TextFieldProps) => {
  const id = useId();
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink-900">{label}</label>
      <label className={cx('input w-full', error && 'input-error')}>
        {icon}
        <input id={id} type={type} value={value} placeholder={placeholder} autoComplete={autoComplete} onChange={(e) => onChange(e.target.value)} aria-invalid={Boolean(error)} aria-describedby={note ? `${id}-note` : undefined} />
      </label>
      {note && <p id={`${id}-note`} className={cx('mt-1 text-xs', error ? 'font-medium text-error' : 'text-slate-500')}>{note}</p>}
    </div>
  );
};
