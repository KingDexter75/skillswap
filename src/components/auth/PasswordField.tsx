import { useId, useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { cx } from '@/lib/format';

interface PasswordFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  autoComplete: 'current-password' | 'new-password';
  placeholder?: string;
}

export const PasswordField = ({ label, value, onChange, error, autoComplete, placeholder = '••••••••' }: PasswordFieldProps) => {
  const [visible, setVisible] = useState(false);
  const id = useId();
  const errId = `${id}-err`;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink-900">{label}</label>
      <label className={cx('input w-full', error && 'input-error')}>
        <Lock className="size-4 text-slate-400" aria-hidden="true" />
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errId : undefined}
        />
        <button
          type="button"
          className="btn btn-ghost btn-xs btn-square"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          aria-pressed={visible}
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </label>
      {error && <p id={errId} className="mt-1 text-xs font-medium text-error">{error}</p>}
    </div>
  );
};
