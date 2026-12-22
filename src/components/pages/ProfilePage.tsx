import { useState, type FormEvent } from 'react';
import type { Profile } from '@/types/skillswap';
import { useGamification } from '@/hooks/useGamification';
import { useAppData } from '@/context/AppData';
import { Tabs } from '@/components/ui/Tabs';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { ProfileHeader } from './profile/ProfileHeader';
import { AboutPanel, AvailabilityPanel, BadgesPanel } from './profile/ProfilePanels';
import { SkillsPanel } from './profile/SkillsPanel';
import { ReputationPanel } from './profile/ReputationPanel';
import { HistoryPanel } from './profile/HistoryPanel';

type ProfileTab = 'about' | 'skills' | 'availability' | 'reviews' | 'badges' | 'history';
type EditableField = 'faculty' | 'field' | 'level' | 'city' | 'bio';

const EDITABLE: { key: EditableField; label: string }[] = [
  { key: 'faculty', label: 'Faculté ou école' },
  { key: 'field', label: 'Filière' },
  { key: 'level', label: "Niveau d'étude" },
  { key: 'city', label: 'Ville' },
];

export const ProfilePage = () => {
  const { offers, wants, reviews, sessions, profile, dispatch } = useAppData();
  const { notify } = useToast();
  const { badges } = useGamification();
  const [tab, setTab] = useState<ProfileTab>('skills');
  const [draft, setDraft] = useState<Pick<Profile, EditableField> | null>(null);

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!draft) return;
    setDraft(null);
    void dispatch({ type: 'profile/update', profile: Object.fromEntries(Object.entries(draft).map(([k, v]) => [k, v.trim()]).filter(([k, v]) => v || k === 'bio')) })
      // Après un échec, le formulaire se rouvre avec ce qui avait été saisi.
      .then((ok) => { if (ok) notify('Profil mis à jour.'); else setDraft(draft); });
  };

  return (
    <>
      <h1 className="sr-only">Mon profil</h1>
      <ProfileHeader onEdit={() => setDraft({ faculty: profile.faculty, field: profile.field, level: profile.level, city: profile.city, bio: profile.bio })} />

      <div className="mt-6">
        <Tabs<ProfileTab>
          ariaLabel="Sections du profil"
          active={tab}
          onChange={setTab}
          items={[
            { id: 'about', label: 'À propos' },
            { id: 'skills', label: 'Compétences', count: offers.length + wants.length },
            { id: 'availability', label: 'Disponibilités' },
            { id: 'reviews', label: 'Réputation', count: reviews.length },
            { id: 'badges', label: 'Badges', count: badges.filter((b) => b.earned).length },
            { id: 'history', label: 'Historique', count: sessions.filter((s) => s.status === 'completed').length },
          ]}
        />
      </div>

      <div className="mt-6" role="tabpanel">
        {tab === 'about' && <AboutPanel />}
        {tab === 'skills' && <SkillsPanel />}
        {tab === 'availability' && <AvailabilityPanel />}
        {tab === 'reviews' && <ReputationPanel />}
        {tab === 'badges' && <BadgesPanel />}
        {tab === 'history' && <HistoryPanel />}
      </div>

      <Modal
        open={draft !== null}
        onClose={() => setDraft(null)}
        title="Modifier le profil"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setDraft(null)}>Annuler</button>
            <button type="submit" form="edit-profile-form" className="btn btn-primary">Enregistrer</button>
          </>
        }
      >
        {draft && (
          <form id="edit-profile-form" className="grid gap-4 sm:grid-cols-2" onSubmit={save}>
            {EDITABLE.map(({ key, label }) => (
              <label key={key}>
                <span className="mb-1.5 block text-sm font-semibold">{label}</span>
                <input className="input w-full" value={draft[key]} maxLength={80} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} />
              </label>
            ))}
            <label className="sm:col-span-2">
              <span className="mb-1.5 block text-sm font-semibold">Présentation</span>
              <textarea className="textarea h-32 w-full" value={draft.bio} maxLength={400} onChange={(e) => setDraft({ ...draft, bio: e.target.value })} />
              <span className="mt-1 block text-right text-xs text-slate-500">{draft.bio.length}/400</span>
            </label>
          </form>
        )}
      </Modal>
    </>
  );
};
