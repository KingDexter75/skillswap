import { useDeferredValue, useState } from 'react';
import { RotateCcw, Search, SearchX, Sparkles } from 'lucide-react';
import type { TutoringOffer } from '@/types/skillswap';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs } from '@/components/ui/Tabs';
import { Pager, usePager } from '@/components/ui/Pager';
import { EmptyState } from '@/components/ui/EmptyState';
import { BookingModal } from '@/components/modals/BookingModal';
import { useAppData } from '@/context/AppData';
import { ME } from '@/lib/me';
import { cx } from '@/lib/format';
import { ProfileCard } from './matching/ProfileCard';
import { CycleCard } from './matching/CycleCard';
import { OtherStudents } from './matching/OtherStudents';
import { useMatching } from '@/hooks/useMatching';

const RECOMMENDED_MIN = 75;

type MatchTab = 'recommendations' | 'offers' | 'requests';

const unique = (values: string[]) => Array.from(new Set(values)).sort();

const filtersFor = (listings: TutoringOffer[]) => [
  { key: 'subject', label: 'Matière', options: unique(listings.map((o) => o.subject)) },
  { key: 'level', label: 'Niveau', options: ['Débutant', 'Intermédiaire', 'Avancé'] },
  { key: 'mode', label: 'Mode', options: ['Distanciel', 'Présentiel'] },
  { key: 'institution', label: 'Établissement', options: unique(listings.map((o) => o.institution)) },
  { key: 'availability', label: 'Disponibilité', options: unique(listings.map((o) => o.availabilityLabel)) },
] as const;

type Filters = Record<ReturnType<typeof filtersFor>[number]['key'], string>;

const EMPTY_FILTERS: Filters = { subject: '', level: '', mode: '', institution: '', availability: '' };

export const MatchingPage = () => {
  const [tab, setTab] = useState<MatchTab>('recommendations');
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [withOthers, setWithOthers] = useState(false);
  const [requested, setRequested] = useState<TutoringOffer | null>(null);
  const { matchOf, cycles, weights } = useMatching();
  const { listings, offers, wants, peers } = useAppData();
  const noSkills = tab === 'recommendations' && offers.length + wants.length === 0;
  const scoreOf = (o: TutoringOffer) => matchOf(o.student.id)?.score ?? 0;
  const inTab = (o: TutoringOffer, t: MatchTab) => (t === 'offers' ? o.kind === 'offer' : t === 'requests' ? o.kind === 'request' : o.kind === 'offer' && o.student.id !== ME && scoreOf(o) >= RECOMMENDED_MIN);

  const setFilter = (key: keyof Filters, value: string) => setFilters((f) => ({ ...f, [key]: value }));
  const activeCount = Object.values(filters).filter(Boolean).length;

  const q = useDeferredValue(query).trim().toLowerCase();
  const results = listings
      .filter((o) => inTab(o, tab))
      .filter((o) => !q || [o.subject, o.student.fullName, o.student.field, ...o.student.offers.map((s) => s.name)].some((v) => v.toLowerCase().includes(q)))
      .filter((o) => !filters.subject || o.subject === filters.subject)
      .filter((o) => !filters.level || o.level === filters.level)
      .filter((o) => !filters.mode || o.mode === filters.mode)
      .filter((o) => !filters.institution || o.institution === filters.institution)
      .filter((o) => !filters.availability || o.availabilityLabel === filters.availability)
    .sort((a, b) => scoreOf(b) - scoreOf(a));

  const recommended = new Set(listings.filter((o) => inTab(o, 'recommendations')).map((o) => o.student.id));
  const others = peers.filter((s) => {
    const skills = [...s.offers, ...s.wants];
    return !recommended.has(s.id)
      && (!q || [s.fullName, s.field, ...skills.map((k) => k.name)].some((v) => v.toLowerCase().includes(q)))
      && (!filters.subject || skills.some((k) => k.name === filters.subject))
      && (!filters.level || skills.some((k) => k.level === filters.level))
      && (!filters.mode || s.learningMode === 'Les deux' || (s.learningMode === 'En ligne') === (filters.mode === 'Distanciel'))
      && (!filters.institution || s.university === filters.institution)
      && (!filters.availability || s.slots.join(', ') === filters.availability);
  });
  const reset = () => { setFilters(EMPTY_FILTERS); setQuery(''); };

  const { shown, ...pager } = usePager(results, 9, [tab, q, ...Object.values(filters)].join('|'));
  const { shown: shownCycles, ...cyclePager } = usePager(cycles, 4);

  const counts = {
    recommendations: listings.filter((o) => inTab(o, 'recommendations')).length,
    offers: listings.filter((o) => inTab(o, 'offers')).length,
    requests: listings.filter((o) => inTab(o, 'requests')).length,
  };

  const selectClass = (active: boolean) => cx('select select-sm w-full', active && 'border-brand-600 bg-brand-50 font-semibold text-brand-700');

  return (
    <>
      <PageHeader title="Trouver un(e) partenaire de tutorat" subtitle="Des étudiants compatibles avec vos compétences et vos disponibilités." />

      <div className="card-surface p-4">
        <label className="input w-full">
          <Search className="size-4 text-slate-500" aria-hidden="true" />
          <input type="search" placeholder="Rechercher une matière, une compétence, un étudiant…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Rechercher un partenaire" />
        </label>
        <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
          {filtersFor(listings).map(({ key, label, options }) => (
            <select key={key} className={selectClass(Boolean(filters[key]))} value={filters[key]} onChange={(e) => setFilter(key, e.target.value)} aria-label={label}>
              <option value="">{label}</option>
              {options.map((o) => <option key={o}>{o}</option>)}
            </select>
          ))}
          <button type="button" className="btn btn-ghost btn-sm" onClick={reset} disabled={activeCount === 0 && !query}>
            <RotateCcw className="size-4" aria-hidden="true" /> Réinitialiser{activeCount > 0 && ` (${activeCount})`}
          </button>
        </div>
        <label className="mt-3 flex w-fit cursor-pointer items-center gap-2 text-sm text-ink-900">
          <input type="checkbox" className="checkbox checkbox-sm checkbox-primary" checked={withOthers} onChange={(e) => setWithOthers(e.target.checked)} />
          Afficher aussi les étudiants sans matching
        </label>
      </div>

      <div className="mt-6">
        <Tabs<MatchTab>
          ariaLabel="Type de résultats"
          active={tab}
          onChange={setTab}
          items={[
            { id: 'recommendations', label: 'Recommandations', count: counts.recommendations },
            { id: 'offers', label: 'Offres', count: counts.offers },
            { id: 'requests', label: 'Demandes', count: counts.requests },
          ]}
        />
      </div>

      {tab === 'recommendations' && results.length > 0 && (
        <p className="mt-4 flex items-center gap-2 text-sm text-slate-500">
          <Sparkles className="size-4 text-brand-600" aria-hidden="true" />
          Offres dont le score de compatibilité atteint {RECOMMENDED_MIN} %, calculé sur 6 critères pondérés.
        </p>
      )}
      {tab === 'recommendations' && cycles.length > 0 && (
        <div>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {shownCycles.map((c) => <CycleCard key={c.map((s) => s.learner.id).join('-')} steps={c} />)}
          </div>
          <Pager {...cyclePager} label="Pages des échanges à trois" />
        </div>
      )}

      <div className="mt-4" role="tabpanel" aria-live="polite">
        {noSkills ? (
          <EmptyState
            icon={Sparkles}
            title="Indiquez vos compétences"
            description="Nous vous proposerons des partenaires dès que vous aurez ajouté ce que vous savez enseigner et ce que vous voulez apprendre."
            action={<a href="#/profile" className="btn btn-primary">Ajouter mes compétences</a>}
          />
        ) : results.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="Aucun profil ne correspond"
            description="Essayez d'élargir vos filtres ou de modifier votre recherche."
            action={<button type="button" className="btn btn-outline btn-sm" onClick={reset}>Effacer les filtres</button>}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {shown.map((o) => {
              const m = matchOf(o.student.id);
              return <ProfileCard key={o.id} offer={o} score={m?.score} details={m?.details} weights={weights} onRequest={setRequested} />;
            })}
          </div>
        )}
        <Pager {...pager} />
      </div>
      {withOthers && <OtherStudents students={others} filter={[q, ...Object.values(filters)].join('|')} />}

      {requested && <BookingModal offer={requested} onClose={() => setRequested(null)} />}
    </>
  );
};
