import { useState, type FormEvent } from 'react';
import { Mail, User } from 'lucide-react';
import type { AppRoute } from '@/types/skillswap';
import { AuthSplitLayout } from './AuthSplitLayout';
import { PasswordField } from './PasswordField';
import { useToast } from '@/components/ui/Toast';
import { cx } from '@/lib/format';

interface RegisterViewProps {
  navigate: (route: AppRoute) => void;
  onRegister: () => void;
}

interface RegisterForm { fullName: string; email: string; password: string; confirm: string; terms: boolean }
type RegisterErrors = Partial<Record<keyof RegisterForm, string>>;

const UNIV_EMAIL_RE = /^[^\s@]+@[a-z0-9-]*univ[a-z0-9.-]*\.[a-z]{2,}$/i;

const passwordStrength = (pwd: string): { score: number; label: string; tone: string } => {
  let score = 0;
  if (pwd.length >= 8) score++;
  if (/[A-Z]/.test(pwd)) score++;
  if (/\d/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;
  const labels = ['Très faible', 'Faible', 'Moyen', 'Bon', 'Excellent'] as const;
  const tones = ['progress-error', 'progress-error', 'progress-warning', 'progress-success', 'progress-success'] as const;
  return { score, label: labels[score] ?? 'Très faible', tone: tones[score] ?? 'progress-error' };
};

export const RegisterView = ({ navigate, onRegister }: RegisterViewProps) => {
  const [form, setForm] = useState<RegisterForm>({ fullName: '', email: '', password: '', confirm: '', terms: false });
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [loading, setLoading] = useState(false);
  const { notify } = useToast();

  const update = <K extends keyof RegisterForm>(key: K, value: RegisterForm[K]) => setForm((f) => ({ ...f, [key]: value }));
  const strength = passwordStrength(form.password);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next: RegisterErrors = {};
    if (form.fullName.trim().split(/\s+/).length < 2) next.fullName = 'Indiquez votre prénom et votre nom.';
    if (!UNIV_EMAIL_RE.test(form.email)) next.email = 'Utilisez votre email universitaire (ex. nom@univ-xxx.cm).';
    if (form.password.length < 8) next.password = 'Au moins 8 caractères requis.';
    if (form.confirm !== form.password || form.confirm === '') next.confirm = 'Les mots de passe ne correspondent pas.';
    if (!form.terms) next.terms = 'Vous devez accepter les conditions pour continuer.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      notify('Compte créé ! Enseignez une première heure pour gagner vos 60 premiers SkillCoins.');
      onRegister();
    }, 800);
  };

  return (
    <AuthSplitLayout
      navigate={navigate}
      heading="Rejoignez la communauté d'entraide étudiante"
      text="Enseignez ce que vous maîtrisez, apprenez ce qui vous manque. Votre temps a de la valeur."
      bullets={['1 heure enseignée = 60 SkillCoins', 'Profil vérifié par votre université', 'Gratuit, sans publicité']}
    >
      <h1 className="text-2xl font-extrabold text-ink-900">Créer un compte étudiant</h1>
      <p className="mt-1 text-sm text-slate-500">Quelques secondes suffisent pour commencer.</p>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor="reg-name" className="mb-1.5 block text-sm font-semibold text-ink-900">Nom complet</label>
          <label className={cx('input w-full', errors.fullName && 'input-error')}>
            <User className="size-4 text-slate-400" aria-hidden="true" />
            <input id="reg-name" autoComplete="name" placeholder="Ex. Dexter Dakleu" value={form.fullName} onChange={(e) => update('fullName', e.target.value)} aria-invalid={Boolean(errors.fullName)} aria-describedby={errors.fullName ? 'reg-name-err' : undefined} />
          </label>
          {errors.fullName && <p id="reg-name-err" className="mt-1 text-xs font-medium text-error">{errors.fullName}</p>}
        </div>

        <div>
          <label htmlFor="reg-email" className="mb-1.5 block text-sm font-semibold text-ink-900">Email universitaire</label>
          <label className={cx('input w-full', errors.email && 'input-error')}>
            <Mail className="size-4 text-slate-400" aria-hidden="true" />
            <input id="reg-email" type="email" autoComplete="email" placeholder="nom@univ-xxx.cm" value={form.email} onChange={(e) => update('email', e.target.value)} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'reg-email-err' : 'reg-email-hint'} />
          </label>
          {errors.email ? (
            <p id="reg-email-err" className="mt-1 text-xs font-medium text-error">{errors.email}</p>
          ) : (
            <p id="reg-email-hint" className="mt-1 text-xs text-slate-400">Exemple : nom@univ-xxx.cm</p>
          )}
        </div>

        <div>
          <PasswordField label="Mot de passe" value={form.password} onChange={(v) => update('password', v)} error={errors.password} autoComplete="new-password" />
          {form.password && (
            <div className="mt-2 flex items-center gap-2">
              <progress className={cx('progress h-1.5 flex-1', strength.tone)} value={strength.score} max={4} aria-label="Robustesse du mot de passe" />
              <span className="text-xs font-medium text-slate-500">{strength.label}</span>
            </div>
          )}
        </div>

        <PasswordField label="Confirmer le mot de passe" value={form.confirm} onChange={(v) => update('confirm', v)} error={errors.confirm} autoComplete="new-password" />

        <div>
          <label className="flex cursor-pointer items-start gap-2.5 text-sm text-slate-600">
            <input type="checkbox" className={cx('checkbox checkbox-primary checkbox-sm mt-0.5', errors.terms && 'checkbox-error')} checked={form.terms} onChange={(e) => update('terms', e.target.checked)} aria-invalid={Boolean(errors.terms)} />
            <span>
              J'accepte les <a href="#cgu" className="link font-semibold text-brand-700" onClick={(e) => e.preventDefault()}>conditions générales d'utilisation</a> et la{' '}
              <a href="#confidentialite" className="link font-semibold text-brand-700" onClick={(e) => e.preventDefault()}>politique de confidentialité</a>.
            </span>
          </label>
          {errors.terms && <p className="mt-1 text-xs font-medium text-error">{errors.terms}</p>}
        </div>

        <button type="submit" className="btn btn-primary w-full" disabled={loading}>
          {loading ? <span className="loading loading-spinner loading-sm" aria-label="Création du compte" /> : "S'inscrire"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Vous avez déjà un compte ?{' '}
        <button type="button" className="link link-hover font-semibold text-brand-700" onClick={() => navigate('login')}>Se connecter</button>
      </p>
    </AuthSplitLayout>
  );
};
