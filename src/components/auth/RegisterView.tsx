import { useMemo, useState, type FormEvent } from 'react';
import { ArrowLeft, Mail, User } from 'lucide-react';
import type { AppRoute } from '@/types/skillswap';
import { validateAccount, validateProfile, type AccountForm, type Errors, type ProfileForm } from '@/domain/registration';
import { useToast } from '@/components/ui/Toast';
import { cx } from '@/lib/format';
import { AuthSplitLayout } from './AuthSplitLayout';
import { PasswordField } from './PasswordField';
import { TextField } from './TextField';
import { RegisterProfileStep } from './RegisterProfileStep';

interface RegisterViewProps {
  navigate: (route: AppRoute) => void;
  onRegister: (account: AccountForm, profile: ProfileForm, photo?: File) => Promise<void>;
}

const passwordStrength = (pwd: string): { score: number; label: string; tone: string } => {
  const score = [pwd.length >= 8, /[A-Z]/.test(pwd), /\d/.test(pwd), /[^A-Za-z0-9]/.test(pwd)].filter(Boolean).length;
  const labels = ['Très faible', 'Faible', 'Moyen', 'Bon', 'Excellent'] as const;
  return { score, label: labels[score] ?? 'Très faible', tone: score < 2 ? 'progress-error' : score < 3 ? 'progress-warning' : 'progress-success' };
};

export const RegisterView = ({ navigate, onRegister }: RegisterViewProps) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [account, setAccount] = useState<AccountForm>({ fullName: '', email: '', password: '', confirm: '' });
  const [details, setDetails] = useState<ProfileForm>({ university: '', faculty: '', field: '', level: '', city: '', bio: '', terms: false });
  const [photo, setPhoto] = useState<File | undefined>();
  const [errors, setErrors] = useState<Errors<AccountForm & ProfileForm>>({});
  const [loading, setLoading] = useState(false);
  const { notify } = useToast();

  const setA = <K extends keyof AccountForm>(k: K, v: AccountForm[K]) => setAccount((f) => ({ ...f, [k]: v }));
  const setD = <K extends keyof ProfileForm>(k: K, v: ProfileForm[K]) => setDetails((f) => ({ ...f, [k]: v }));
  const strength = passwordStrength(account.password);
  const photoUrl = useMemo(() => (photo && photo.type.startsWith('image/') ? URL.createObjectURL(photo) : undefined), [photo]);
  const initials = account.fullName.trim().split(/\s+/).map((p) => p.charAt(0)).join('').slice(0, 2).toUpperCase();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = step === 1 ? validateAccount(account) : validateProfile(details, photo);
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    if (step === 1) return setStep(2);
    setLoading(true);
    try {
      await onRegister(account, details, photo);
      notify('Compte créé ! 60 SkillCoins de bienvenue vous ont été offerts.');
    } catch (e) {
      notify((e as Error).message, 'error');
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      navigate={navigate}
      heading="Rejoignez la communauté d'entraide étudiante"
      text="Construisez votre identité académique : ce que vous savez enseigner, ce que vous voulez apprendre."
      bullets={['60 SkillCoins offerts à l’inscription', '1 heure enseignée = 60 SkillCoins', 'Profil vérifié par votre université', 'Gratuit, sans publicité']}
    >
      <p className="text-xs font-semibold text-brand-700">Étape {step} sur 2 · {step === 1 ? 'Compte' : 'Profil étudiant'}</p>
      <h1 className="mt-1 text-2xl font-extrabold text-ink-900">Créer un compte étudiant</h1>
      <progress className="progress progress-primary mt-3 h-1.5 w-full" value={step} max={2} aria-label={`Étape ${step} sur 2`} />

      <form className="mt-6 space-y-4" onSubmit={(e) => void submit(e)} noValidate>
        {step === 1 ? (
          <>
            <TextField label="Nom complet" value={account.fullName} onChange={(v) => setA('fullName', v)} error={errors.fullName} icon={<User className="size-4 text-slate-500" aria-hidden="true" />} placeholder="Ex. Sarah Nkoa" autoComplete="name" />
            <TextField label="Email universitaire" type="email" value={account.email} onChange={(v) => setA('email', v)} error={errors.email} hint="Exemple : nom@univ-xxx.cm" icon={<Mail className="size-4 text-slate-500" aria-hidden="true" />} placeholder="nom@univ-xxx.cm" autoComplete="email" />
            <div>
              <PasswordField label="Mot de passe" value={account.password} onChange={(v) => setA('password', v)} error={errors.password} autoComplete="new-password" />
              {account.password && (
                <div className="mt-2 flex items-center gap-2">
                  <progress className={cx('progress h-1.5 flex-1', strength.tone)} value={strength.score} max={4} aria-label="Robustesse du mot de passe" />
                  <span className="text-xs font-medium text-slate-500">{strength.label}</span>
                </div>
              )}
            </div>
            <PasswordField label="Confirmer le mot de passe" value={account.confirm} onChange={(v) => setA('confirm', v)} error={errors.confirm} autoComplete="new-password" />
          </>
        ) : (
          <RegisterProfileStep form={details} errors={errors} update={setD} photoUrl={photoUrl} initials={initials} onPhoto={setPhoto} />
        )}

        <div className="flex gap-2">
          {step === 2 && (
            <button type="button" className="btn btn-ghost" onClick={() => setStep(1)}><ArrowLeft className="size-4" aria-hidden="true" /> Retour</button>
          )}
          <button type="submit" className="btn btn-primary flex-1" disabled={loading}>
            {loading ? <span className="loading loading-spinner loading-sm" aria-label="Création du compte" /> : step === 1 ? 'Continuer' : "S'inscrire"}
          </button>
        </div>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Vous avez déjà un compte ?{' '}
        <button type="button" className="link link-hover font-semibold text-brand-700" onClick={() => navigate('login')}>Se connecter</button>
      </p>
    </AuthSplitLayout>
  );
};
