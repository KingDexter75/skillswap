import { useState } from 'react';
import { useAppData } from '@/context/AppData';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs } from '@/components/ui/Tabs';
import { CatalogTab } from './skills/CatalogTab';
import { ValidationsTab } from './skills/ValidationsTab';
import { BadgesTab } from './skills/BadgesTab';

type SkillsTab = 'catalog' | 'validations' | 'badges';

export const AdminSkillsPage = () => {
  const { topics, offers, peerValidations } = useAppData();
  const [tab, setTab] = useState<SkillsTab>('validations');
  const pending = offers.filter((s) => s.certificationRequested).length + peerValidations.length;
  return (
    <>
      <PageHeader title="Compétences et badges" subtitle="Catalogue des compétences, certification des compétences soumises et gestion des badges." />
      <Tabs<SkillsTab>
        ariaLabel="Gestion des compétences"
        active={tab}
        onChange={setTab}
        items={[
          { id: 'validations', label: 'Validations', count: pending },
          { id: 'catalog', label: 'Catalogue', count: topics.length },
          { id: 'badges', label: 'Badges' },
        ]}
      />
      <div className="mt-5" role="tabpanel">
        {tab === 'catalog' && <CatalogTab />}
        {tab === 'validations' && <ValidationsTab />}
        {tab === 'badges' && <BadgesTab />}
      </div>
    </>
  );
};
