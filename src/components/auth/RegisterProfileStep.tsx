import { ImagePlus } from 'lucide-react';
import { LEVELS, type Errors, type ProfileForm } from '@/domain/registration';
import { useAppData } from '@/context/AppData';
import { Avatar } from '@/components/ui/Avatar';
import { cx } from '@/lib/format';
import { TextField } from './TextField';

interface Props {
  form: ProfileForm;
  errors: Errors<ProfileForm>;
  update: <K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) => void;
  photoUrl?: string;
  initials: string;
  onPhoto: (file: File | undefined) => void;
}

const FieldError = ({ text }: { text?: string }) => (text ? <p className="mt-1 text-xs font-medium text-error">{text}</p> : null);

export const RegisterProfileStep = ({ form, errors, update, photoUrl, initials, onPhoto }: Props) => {
  const { institutions } = useAppData();
  return (
  <>
    <div className="flex items-center gap-4">
      <Avatar initials={initials || '?'} src={photoUrl} size="lg" label="Aperçu de la photo de profil" />
      <div>
        <label className="btn btn-outline btn-sm border-base-300">
          <ImagePlus className="size-4" aria-hidden="true" /> Photo de profil (facultative)
          <input type="file" accept="image/*" className="hidden" onChange={(e) => onPhoto(e.target.files?.[0])} aria-label="Photo de profil" />
        </label>
        <FieldError text={errors.photo} />
      </div>
    </div>
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-ink-900">Établissement universitaire</span>
      <select className={cx('select w-full', errors.university && 'select-error')} value={form.university} onChange={(e) => update('university', e.target.value)} aria-label="Établissement universitaire">
        <option value="">Choisir…</option>
        {institutions.filter((i) => i.status === 'Vérifié').map((i) => <option key={i.id}>{i.name}</option>)}
      </select>
      <FieldError text={errors.university} />
    </label>
    <TextField label="Faculté ou école" value={form.faculty} onChange={(v) => update('faculty', v)} error={errors.faculty} placeholder="Ex. Faculté des Sciences" />
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField label="Filière" value={form.field} onChange={(v) => update('field', v)} error={errors.field} placeholder="Ex. Informatique" />
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold text-ink-900">Niveau d'étude</span>
        <select className={cx('select w-full', errors.level && 'select-error')} value={form.level} onChange={(e) => update('level', e.target.value)} aria-label="Niveau d'étude">
          <option value="">Choisir…</option>
          {LEVELS.map((l) => <option key={l}>{l}</option>)}
        </select>
        <FieldError text={errors.level} />
      </label>
    </div>
    <TextField label="Ville" value={form.city} onChange={(v) => update('city', v)} error={errors.city} placeholder="Ex. Douala" autoComplete="address-level2" />
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-ink-900">Présentation</span>
      <textarea className="textarea h-20 w-full" maxLength={300} value={form.bio} onChange={(e) => update('bio', e.target.value)} placeholder="Ce que vous aimez enseigner, ce que vous voulez apprendre…" aria-label="Présentation" />
      <span className="block text-right text-xs text-slate-400">{form.bio.length}/300</span>
    </label>
    <div>
      <label className="flex cursor-pointer items-start gap-2.5 text-sm text-slate-600">
        <input type="checkbox" className={cx('checkbox checkbox-primary checkbox-sm mt-0.5', errors.terms && 'checkbox-error')} checked={form.terms} onChange={(e) => update('terms', e.target.checked)} aria-invalid={Boolean(errors.terms)} />
        <span>J'accepte les conditions générales d'utilisation et la politique de confidentialité.</span>
      </label>
      <FieldError text={errors.terms} />
    </div>
  </>
  );
};
