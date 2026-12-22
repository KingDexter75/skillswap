import { useState, type FormEvent } from 'react';
import { ArrowRight, Mail } from 'lucide-react';
import type { AppRoute, UserRole } from '@/types/skillswap';
import { AuthSplitLayout } from './AuthSplitLayout';
import { PasswordField } from './PasswordField';
import { GoogleLogo, MicrosoftLogo } from './SsoIcons';
import { useToast } from '@/components/ui/Toast';
import { cx } from '@/lib/format';

interface LoginViewProps {
  navigate: (route: AppRoute) => void;
  onLogin: (role: UserRole) => void;
}

interface LoginErrors { email?: string; password?: string }

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LoginView = ({ navigate, onLogin }: LoginViewProps) => {
  const [email, setEmail] = useState('dexter.dakleu@univ-douala.cm');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<LoginErrors>({});
  const [loading, setLoading] = useState(false);
  const { notify } = useToast();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next: LoginErrors = {};
    if (!EMAIL_RE.test(email)) next.email = 'Veuillez saisir un email valide.';
    if (password.length < 6) next.password = 'Le mot de passe doit contenir au moins 6 caractères.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      const role: UserRole = email.toLowerCase().startsWith('admin') ? 'admin' : 'student';
      notify(role === 'admin' ? 'Connexion administrateur réussie.' : 'Bon retour sur SkillSwap !');
      onLogin(role);
    }, 700);
  };

  const sso = (provider: string) => {
    notify(`Connexion via ${provider} réussie.`, 'info');
    onLogin('student');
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

      <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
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

        <div className="flex items-center justify-between">
          <label className="flex min-h-6 cursor-pointer items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" className="checkbox checkbox-primary checkbox-sm" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            Se souvenir de moi
          </label>
          <button type="button" className="link link-hover min-h-6 text-sm font-semibold text-brand-700" onClick={() => notify('Un lien de réinitialisation a été envoyé à votre adresse.', 'info')}>
            Mot de passe oublié ?
          </button>
        </div>

        <button type="submit" className="btn btn-primary w-full" disabled={loading}>
          {loading ? <span className="loading loading-spinner loading-sm" aria-label="Connexion en cours" /> : <>Se connecter <ArrowRight className="size-4" aria-hidden="true" /></>}
        </button>
      </form>

      <div className="divider my-6 text-xs text-slate-500">ou continuer avec</div>

      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="btn btn-outline border-base-300 font-semibold hover:bg-base-200 hover:text-ink-900" onClick={() => sso('Google')}>
          <GoogleLogo /> Google
        </button>
        <button type="button" className="btn btn-outline border-base-300 font-semibold hover:bg-base-200 hover:text-ink-900" onClick={() => sso('Microsoft')}>
          <MicrosoftLogo /> Microsoft
        </button>
      </div>

      <p className="mt-6 text-center text-sm text-slate-500">
        Pas encore de compte ?{' '}
        <button type="button" className="link link-hover font-semibold text-brand-700" onClick={() => navigate('register')}>S'inscrire</button>
      </p>
      <p className="mt-3 rounded-lg bg-base-200 px-3 py-2 text-center text-xs text-slate-500">
        Démo : un email commençant par « admin » ouvre l'espace administrateur.
      </p>
    </AuthSplitLayout>
  );
};
