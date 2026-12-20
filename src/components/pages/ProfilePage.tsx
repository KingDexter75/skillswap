import { useState, type FormEvent } from 'react';
import { currentStudent } from '@/data/mockData';
import { useAppData } from '@/context/AppData';
import { Tabs } from '@/components/ui/Tabs';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { ProfileHeader } from './profile/ProfileHeader';
import { AboutPanel, AvailabilityPanel, BadgesPanel, ReviewsPanel } from './profile/ProfilePanels';
import { SkillsPanel } from './profile/SkillsPanel';

type ProfileTab = 'about' | 'skills' | 'availability' | 'reviews' | 'badges';

export const ProfilePage = () => {
  const { offers, wants } = useAppData();
  const { notify } = useToast();
  const [tab, setTab] = useState<ProfileTab>('skills');
  const [profile, setProfile] = useState({ bio: currentStudent.bio, field: currentStudent.field });
  const [draft, setDraft] = useState<typeof profile | null>(null);

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!draft) return;
    setProfile({ bio: draft.bio.trim() || profile.bio, field: draft.field.trim() || profile.field });
    setDraft(null);
    notify('Profil mis à jour.');
  };

  return (
    <>
      <h1 className="sr-only">Mon profil</h1>
      <ProfileHeader {...profile} onEdit={() => setDraft(profile)} />

      <div className="mt-6">
        <Tabs<ProfileTab>
          ariaLabel="Sections du profil"
          active={tab}
          onChange={setTab}
          items={[
            { id: 'about', label: 'À propos' },
            { id: 'skills', label: 'Compétences', count: offers.length + wants.length },
            { id: 'availability', label: 'Disponibilités' },
            { id: 'reviews', label: 'Avis', count: currentStudent.reviews.length },
            { id: 'badges', label: 'Badges', count: currentStudent.badges.filter((b) => b.earned).length },
          ]}
        />
      </div>

      <div className="mt-6" role="tabpanel">
        {tab === 'about' && <AboutPanel {...profile} />}
        {tab === 'skills' && <SkillsPanel />}
        {tab === 'availability' && <AvailabilityPanel />}
        {tab === 'reviews' && <ReviewsPanel />}
        {tab === 'badges' && <BadgesPanel />}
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
          <form id="edit-profile-form" className="space-y-4" onSubmit={save}>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Filière</span>
              <input className="input w-full" value={draft.field} onChange={(e) => setDraft({ ...draft, field: e.target.value })} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Biographie</span>
              <textarea className="textarea h-32 w-full" value={draft.bio} maxLength={400} onChange={(e) => setDraft({ ...draft, bio: e.target.value })} />
              <span className="mt-1 block text-right text-xs text-slate-400">{draft.bio.length}/400</span>
            </label>
          </form>
        )}
      </Modal>
    </>
  );
};
