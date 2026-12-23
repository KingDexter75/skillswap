import { useMemo, useState, type FormEvent } from 'react';
import { ImagePlus } from 'lucide-react';
import { useAppData } from '@/context/AppData';
import { LEVELS } from '@/domain/registration';
import { uploadPhoto } from '@/lib/api';
import { Avatar } from '@/components/ui/Avatar';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

const FIELDS = [{ key: 'faculty', label: 'Faculté ou école' }, { key: 'field', label: 'Filière' }, { key: 'city', label: 'Ville' }] as const;
const title = 'mb-1.5 block text-sm font-semibold';

export const ProfileModal = ({ onClose }: { onClose: () => void }) => {
  const { profile, dispatch } = useAppData();
  const { notify } = useToast();
  const [draft, setDraft] = useState({ faculty: profile.faculty, field: profile.field, level: profile.level, city: profile.city, bio: profile.bio });
  const [photo, setPhoto] = useState<File>();
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const preview = useMemo(() => (photo ? URL.createObjectURL(photo) : profile.photoUrl), [photo, profile.photoUrl]);
  const set = (key: keyof typeof draft, value: string) => setDraft((d) => ({ ...d, [key]: value }));

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!draft.faculty.trim() || !draft.field.trim() || !draft.city.trim()) return setError('La faculté, la filière et la ville sont obligatoires.');
    setSending(true);
    setError('');
    try {
      const sent = photo && (await uploadPhoto(photo));
      const saved = await dispatch({ type: 'profile/update', profile: { ...draft, faculty: draft.faculty.trim(), field: draft.field.trim(), city: draft.city.trim(), bio: draft.bio.trim(), ...(sent && { photoId: sent.id, photoUrl: sent.url }) } });
      if (!saved) throw new Error('Le profil n’a pas été enregistré. Réessayez.');
      notify('Profil mis à jour.');
      onClose();
    } catch (problem) {
      setError((problem as Error).message);
      setSending(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Modifier le profil"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Annuler</button>
          <button type="submit" form="edit-profile-form" className="btn btn-primary" disabled={sending}>{sending ? 'Enregistrement…' : 'Enregistrer'}</button>
        </>
      }
    >
      <form id="edit-profile-form" className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => void save(e)} noValidate>
        <div className="flex items-center gap-4 sm:col-span-2">
          <Avatar initials={profile.initials} src={preview} size="lg" label="Aperçu de la photo de profil" />
          <label className="btn btn-outline btn-sm border-base-300 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-700">
            <ImagePlus className="size-4" aria-hidden="true" /> Changer la photo
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => setPhoto(e.target.files?.[0])} />
          </label>
        </div>
        {FIELDS.map(({ key, label }) => (
          <label key={key}>
            <span className={title}>{label}</span>
            <input className="input w-full" value={draft[key]} maxLength={80} onChange={(e) => set(key, e.target.value)} />
          </label>
        ))}
        <label>
          <span className={title}>Niveau d'étude</span>
          <select className="select w-full" value={draft.level} onChange={(e) => set('level', e.target.value)}>
            {[...new Set([profile.level, ...LEVELS])].map((l) => <option key={l}>{l}</option>)}
          </select>
        </label>
        <label className="sm:col-span-2">
          <span className={title}>Présentation</span>
          <textarea className="textarea h-32 w-full" value={draft.bio} maxLength={400} onChange={(e) => set('bio', e.target.value)} />
          <span className="mt-1 block text-right text-xs text-slate-500">{draft.bio.length}/400</span>
        </label>
        {error && <p className="text-sm font-medium text-error sm:col-span-2" role="alert">{error}</p>}
      </form>
    </Modal>
  );
};
