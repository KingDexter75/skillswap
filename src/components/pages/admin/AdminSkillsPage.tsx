import { useState } from 'react';
import { useAppData } from '@/context/AppData';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs } from '@/components/ui/Tabs';
import { CatalogTab } from './skills/CatalogTab';
import { BadgesTab } from './skills/BadgesTab';

type SkillsTab = 'catalog' | 'badges';

export const AdminSkillsPage = () => {
  const { topics } = useAppData();
  const [tab, setTab] = useState<SkillsTab>('catalog');
  return (
    <>
      <PageHeader title="Compétences et badges" subtitle="Catalogue des compétences et gestion des badges. Les compétences sont certifiées par le test de l'IA." />
      <Tabs<SkillsTab>
        ariaLabel="Gestion des compétences"
        active={tab}
        onChange={setTab}
        items={[
          { id: 'catalog', label: 'Catalogue', count: topics.length },
          { id: 'badges', label: 'Badges' },
        ]}
      />
      <div className="mt-5" role="tabpanel">
        {tab === 'catalog' && <CatalogTab />}
        {tab === 'badges' && <BadgesTab />}
      </div>
    </>
  );
};
