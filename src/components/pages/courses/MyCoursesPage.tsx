import { useState } from 'react';
import { GraduationCap, Plus } from 'lucide-react';
import type { Navigate } from '@/hooks/useHashRoute';
import { ME } from '@/lib/me';
import { hasBought, ownsCourse } from '@/domain/rewards';
import { useAppData } from '@/context/AppData';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs } from '@/components/ui/Tabs';
import { Pager, usePager } from '@/components/ui/Pager';
import { EmptyState } from '@/components/ui/EmptyState';
import { CourseCard } from './CourseCard';

type Tab = 'learning' | 'published';

export const MyCoursesPage = ({ navigate }: { navigate: Navigate }) => {
  const { courses, progress, ledger } = useAppData();
  const [tab, setTab] = useState<Tab>('learning');
  const lists: Record<Tab, typeof courses> = {
    learning: courses.filter((c) => progress[c.id] || hasBought(ledger, c.id, ME)),
    published: courses.filter((c) => c.authorId === ME),
  };
  const list = lists[tab];
  const { shown, ...pager } = usePager(list, 9, tab);
  return (
    <>
      <PageHeader
        title="Mes formations"
        subtitle="Les formations que vous suivez et celles que vous avez publiées."
        actions={<button type="button" className="btn btn-primary" onClick={() => navigate('course-new')}><Plus className="size-4" aria-hidden="true" /> Publier une formation</button>}
      />
      <Tabs<Tab> ariaLabel="Mes formations" active={tab} onChange={setTab} items={[{ id: 'learning', label: 'Suivies', count: lists.learning.length }, { id: 'published', label: 'Publiées', count: lists.published.length }]} />
      <div className="mt-5" role="tabpanel">
        {list.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title={tab === 'learning' ? 'Aucune formation commencée' : 'Aucune formation publiée'}
            description={tab === 'learning' ? 'Parcourez le catalogue pour commencer une formation.' : 'Partagez votre savoir en courtes vidéos.'}
            action={<button type="button" className="btn btn-primary btn-sm" onClick={() => navigate(tab === 'learning' ? 'courses' : 'course-new')}>{tab === 'learning' ? 'Voir le catalogue' : 'Publier une formation'}</button>}
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((c) => <CourseCard key={c.id} course={c} onOpen={() => navigate('courses', progress[c.id] && ownsCourse(ledger, c, ME) ? `${c.id}/learn` : c.id)} />)}
          </div>
        )}
        <Pager {...pager} />
      </div>
    </>
  );
};
