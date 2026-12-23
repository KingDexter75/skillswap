import { useState } from 'react';
import { useGamification } from '@/hooks/useGamification';
import { useAppData } from '@/context/AppData';
import { Tabs } from '@/components/ui/Tabs';
import { PasswordModal } from '@/components/modals/PasswordModal';
import { ProfileModal } from '@/components/modals/ProfileModal';
import { ProfileHeader } from './profile/ProfileHeader';
import { AboutPanel, AvailabilityPanel, BadgesPanel } from './profile/ProfilePanels';
import { SkillsPanel } from './profile/SkillsPanel';
import { ReputationPanel } from './profile/ReputationPanel';
import { HistoryPanel } from './profile/HistoryPanel';

type ProfileTab = 'about' | 'skills' | 'availability' | 'reviews' | 'badges' | 'history';

export const ProfilePage = () => {
  const { offers, wants, reviews, sessions } = useAppData();
  const { badges } = useGamification();
  const [tab, setTab] = useState<ProfileTab>('skills');
  const [editing, setEditing] = useState<'profile' | 'password' | null>(null);

  return (
    <>
      <h1 className="sr-only">Mon profil</h1>
      <ProfileHeader onEdit={() => setEditing('profile')} onPassword={() => setEditing('password')} />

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

      {editing === 'profile' && <ProfileModal onClose={() => setEditing(null)} />}
      {editing === 'password' && <PasswordModal onClose={() => setEditing(null)} />}
    </>
  );
};
