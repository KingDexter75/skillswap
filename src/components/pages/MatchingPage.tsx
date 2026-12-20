import { useMemo, useState } from 'react';
import { RotateCcw, Search, SearchX, Sparkles } from 'lucide-react';
import type { TutoringOffer } from '@/types/skillswap';
import { institutionsList, tutoringOffers } from '@/data/mockData';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs } from '@/components/ui/Tabs';
import { EmptyState } from '@/components/ui/EmptyState';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { ExchangeRequestModal } from '@/components/modals/ExchangeRequestModal';
import { useSimulatedLoading } from '@/hooks/useSimulatedLoading';
import { cx } from '@/lib/format';
import { ProfileCard } from './matching/ProfileCard';

type MatchTab = 'recommendations' | 'offers' | 'requests';

const unique = (values: string[]) => Array.from(new Set(values)).sort();

const FILTERS = [
  { key: 'subject', label: 'Matière', options: unique(tutoringOffers.map((o) => o.subject)) },
  { key: 'level', label: 'Niveau', options: ['Débutant', 'Intermédiaire', 'Avancé'] },
  { key: 'mode', label: 'Mode', options: ['Distanciel', 'Présentiel'] },
  { key: 'institution', label: 'Établissement', options: [...institutionsList] },
  { key: 'availability', label: 'Disponibilité', options: unique(tutoringOffers.map((o) => o.availabilityLabel)) },
] as const;

type Filters = Record<(typeof FILTERS)[number]['key'], string>;

const EMPTY_FILTERS: Filters = { subject: '', level: '', mode: '', institution: '', availability: '' };

export const MatchingPage = () => {
  const [tab, setTab] = useState<MatchTab>('recommendations');
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [requested, setRequested] = useState<TutoringOffer | null>(null);
  const loading = useSimulatedLoading(`matching-${tab}`, 400);

  const setFilter = (key: keyof Filters, value: string) => setFilters((f) => ({ ...f, [key]: value }));
  const activeCount = Object.values(filters).filter(Boolean).length;

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tutoringOffers
      .filter((o) => (tab === 'offers' ? o.kind === 'offer' : tab === 'requests' ? o.kind === 'request' : o.matchScore >= 80))
      .filter((o) => !q || [o.subject, o.student.fullName, o.student.field, ...o.student.offers.map((s) => s.name)].some((v) => v.toLowerCase().includes(q)))
      .filter((o) => !filters.subject || o.subject === filters.subject)
      .filter((o) => !filters.level || o.level === filters.level)
      .filter((o) => !filters.mode || o.mode === filters.mode)
      .filter((o) => !filters.institution || o.institution === filters.institution)
      .filter((o) => !filters.availability || o.availabilityLabel === filters.availability)
      .sort((a, b) => b.matchScore - a.matchScore);
  }, [tab, query, filters]);

  const counts = {
    recommendations: tutoringOffers.filter((o) => o.matchScore >= 80).length,
    offers: tutoringOffers.filter((o) => o.kind === 'offer').length,
    requests: tutoringOffers.filter((o) => o.kind === 'request').length,
  };

  const selectClass = (active: boolean) => cx('select select-sm w-full', active && 'border-brand-600 bg-brand-50 font-semibold text-brand-700');

  return (
    <>
      <PageHeader title="Trouver un(e) partenaire de tutorat" subtitle="Des étudiants compatibles avec vos compétences et vos disponibilités." />

      <div className="card-surface p-4">
        <label className="input w-full">
          <Search className="size-4 text-slate-400" aria-hidden="true" />
          <input type="search" placeholder="Rechercher une matière, une compétence, un étudiant…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Rechercher un partenaire" />
        </label>
        <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
          {FILTERS.map(({ key, label, options }) => (
            <select key={key} className={selectClass(Boolean(filters[key]))} value={filters[key]} onChange={(e) => setFilter(key, e.target.value)} aria-label={label}>
              <option value="">{label}</option>
              {options.map((o) => <option key={o}>{o}</option>)}
            </select>
          ))}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setFilters(EMPTY_FILTERS); setQuery(''); }} disabled={activeCount === 0 && !query}>
            <RotateCcw className="size-4" aria-hidden="true" /> Réinitialiser{activeCount > 0 && ` (${activeCount})`}
          </button>
        </div>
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

      {tab === 'recommendations' && !loading && results.length > 0 && (
        <p className="mt-4 flex items-center gap-2 text-sm text-slate-500">
          <Sparkles className="size-4 text-brand-600" aria-hidden="true" />
          Sélection basée sur vos compétences recherchées : Mathématiques, Anglais technique, Design.
        </p>
      )}

      <div className="mt-4" role="tabpanel" aria-live="polite">
        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" role="status">
            <span className="sr-only">Chargement des profils…</span>
            {[1, 2, 3].map((i) => <CardSkeleton key={i} lines={4} />)}
          </div>
        ) : results.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="Aucun profil ne correspond"
            description="Essayez d'élargir vos filtres ou de modifier votre recherche."
            action={<button type="button" className="btn btn-outline btn-sm" onClick={() => { setFilters(EMPTY_FILTERS); setQuery(''); }}>Effacer les filtres</button>}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {results.map((o) => <ProfileCard key={o.id} offer={o} onRequest={setRequested} />)}
          </div>
        )}
      </div>

      <ExchangeRequestModal offer={requested} onClose={() => setRequested(null)} />
    </>
  );
};
