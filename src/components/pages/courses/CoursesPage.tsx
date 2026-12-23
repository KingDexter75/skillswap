import { useDeferredValue, useState } from 'react';
import { Plus, Search, SearchX } from 'lucide-react';
import type { Navigate } from '@/hooks/useHashRoute';
import { useAppData } from '@/context/AppData';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pager, usePager } from '@/components/ui/Pager';
import { EmptyState } from '@/components/ui/EmptyState';
import { cx } from '@/lib/format';
import { CourseCard } from './CourseCard';

const LEVELS = ['Débutant', 'Intermédiaire', 'Avancé'] as const;

export const CoursesPage = ({ navigate }: { navigate: Navigate }) => {
  const { courses, topics } = useAppData();
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState('');
  const q = useDeferredValue(query).trim().toLowerCase();
  const list = courses.filter(
    (c) => (!q || `${c.title} ${c.subtitle} ${c.authorName}`.toLowerCase().includes(q)) && (!topic || c.topic === topic) && (!level || c.level === level),
  );
  const { shown, ...pager } = usePager(list, 9, [q, topic, level].join('|'));
  const used = topics.filter((t) => courses.some((c) => c.topic === t.id));
  const sel = (active: boolean) => cx('select select-sm w-full sm:w-48', active && 'border-brand-600 bg-brand-50 font-semibold text-brand-700');

  return (
    <>
      <PageHeader
        title="Formations vidéo"
        subtitle="Des cours en courtes vidéos, créés par les étudiants de la communauté."
        actions={
          <>
            <button type="button" className="btn btn-outline border-base-300" onClick={() => navigate('my-courses')}>Mes formations</button>
            <button type="button" className="btn btn-primary" onClick={() => navigate('course-new')}><Plus className="size-4" aria-hidden="true" /> Publier une formation</button>
          </>
        }
      />
      <div className="card-surface flex flex-col gap-3 p-4 sm:flex-row">
        <label className="input w-full">
          <Search className="size-4 text-slate-500" aria-hidden="true" />
          <input type="search" placeholder="Rechercher une formation, un formateur…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Rechercher une formation" />
        </label>
        <select className={sel(Boolean(topic))} value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Domaine">
          <option value="">Tous les domaines</option>
          {used.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
        <select className={sel(Boolean(level))} value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Niveau">
          <option value="">Tous les niveaux</option>
          {LEVELS.map((l) => <option key={l}>{l}</option>)}
        </select>
      </div>
      <p className="mt-5 text-sm text-slate-500"><strong className="text-ink-900">{list.length}</strong> formation{list.length > 1 ? 's' : ''}</p>
      {list.length === 0 ? (
        <div className="mt-3"><EmptyState icon={SearchX} title="Aucune formation trouvée" description="Modifiez votre recherche ou publiez la première formation sur ce sujet." /></div>
      ) : (
        <div className="mt-3 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((c) => <CourseCard key={c.id} course={c} onOpen={() => navigate('courses', c.id)} />)}
        </div>
      )}
      <Pager {...pager} />
    </>
  );
};
