import { useState, type FormEvent } from 'react';
import { ArrowRight, Mail } from 'lucide-react';
import type { AppRoute } from '@/types/skillswap';
import { AuthSplitLayout } from './AuthSplitLayout';
import { PasswordField } from './PasswordField';
import { cx } from '@/lib/format';

interface LoginViewProps {
  navigate: (route: AppRoute) => void;
  onLogin: (email: string, password: string) => Promise<void>;
}

interface LoginErrors { email?: string; password?: string }

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LoginView = ({ navigate, onLogin }: LoginViewProps) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<LoginErrors>({});
  const [refusal, setRefusal] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next: LoginErrors = {};
    if (!EMAIL_RE.test(email)) next.email = 'Veuillez saisir un email valide.';
    if (password.length < 6) next.password = 'Le mot de passe doit contenir au moins 6 caractères.';
    setErrors(next);
    setRefusal('');
    if (Object.keys(next).length > 0) return;
    setLoading(true);
    try {
      await onLogin(email, password);
    } catch (e) {
      setRefusal((e as Error).message);
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      navigate={navigate}
      heading="Content de vous revoir sur SkillSwap"
      text="Retrouvez vos sessions, vos partenaires de tutorat et votre solde de SkillCoins."
      bullets={['Vos sessions synchronisées', 'Messagerie avec vos partenaires', 'Suivi de vos SkillCoins en temps réel']}
    >
      <h1 className="text-2xl font-extrabold text-ink-900">Connexion</h1>
      <p className="mt-1 text-sm text-slate-500">Connectez-vous avec votre compte universitaire.</p>

      <form className="mt-6 space-y-4" onSubmit={(e) => void handleSubmit(e)} noValidate>
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-sm font-semibold text-ink-900">Email universitaire</label>
          <label className={cx('input w-full', errors.email && 'input-error')}>
            <Mail className="size-4 text-slate-500" aria-hidden="true" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="nom@univ-xxx.cm"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'login-email-err' : undefined}
            />
          </label>
          {errors.email && <p id="login-email-err" className="mt-1 text-xs font-medium text-error">{errors.email}</p>}
        </div>

        <PasswordField label="Mot de passe" value={password} onChange={setPassword} error={errors.password} autoComplete="current-password" />

        {refusal && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-error">{refusal}</p>}

        <button type="submit" className="btn btn-primary w-full" disabled={loading}>
          {loading ? <span className="loading loading-spinner loading-sm" aria-label="Connexion en cours" /> : <>Se connecter <ArrowRight className="size-4" aria-hidden="true" /></>}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Pas encore de compte ?{' '}
        <button type="button" className="link link-hover font-semibold text-brand-700" onClick={() => navigate('register')}>S'inscrire</button>
      </p>
    </AuthSplitLayout>
  );
};
