import { useMemo, useState } from 'react';
import { Download, FileText, FileType2, Presentation, Plus, Search, SearchX, Star, Check, User } from 'lucide-react';
import type { ResourceFileType, ResourceItem } from '@/types/skillswap';
import { subjectsList } from '@/data/mockData';
import { useAppData } from '@/context/AppData';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { AddResourceModal } from '@/components/modals/AddResourceModal';
import { useToast } from '@/components/ui/Toast';
import { useSimulatedLoading } from '@/hooks/useSimulatedLoading';
import { cx, decimalFr, integerFr, parseIsoDate, shortDate } from '@/lib/format';

type DateFilter = '' | '7' | '30' | '90';
type RatingFilter = '' | '4.5' | '4';
type SortKey = 'recent' | 'rating' | 'downloads';

const TODAY = new Date(2026, 11, 20);

const FILE_STYLE: Record<ResourceFileType, { icon: typeof FileText; tone: string; label: string }> = {
  PDF: { icon: FileText, tone: 'bg-red-50 text-red-600', label: 'PDF' },
  DOCX: { icon: FileType2, tone: 'bg-sky-50 text-sky-600', label: 'DOCX / Word' },
  PPTX: { icon: Presentation, tone: 'bg-orange-50 text-orange-600', label: 'PPTX' },
};

const daysSince = (iso: string) => Math.round((TODAY.getTime() - parseIsoDate(iso).getTime()) / 86_400_000);

export const ResourcesPage = () => {
  const { resources, dispatch } = useAppData();
  const { notify } = useToast();
  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState('');
  const [fileType, setFileType] = useState<'' | ResourceFileType>('');
  const [dateFilter, setDateFilter] = useState<DateFilter>('');
  const [ratingFilter, setRatingFilter] = useState<RatingFilter>('');
  const [sort, setSort] = useState<SortKey>('recent');
  const [addOpen, setAddOpen] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [downloaded, setDownloaded] = useState<Set<string>>(new Set());
  const loading = useSimulatedLoading('resources');

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return resources
      .filter((r) => !q || `${r.title} ${r.description} ${r.author}`.toLowerCase().includes(q))
      .filter((r) => !subject || r.subject === subject)
      .filter((r) => !fileType || r.fileType === fileType)
      .filter((r) => !dateFilter || daysSince(r.uploadedAt) <= Number(dateFilter))
      .filter((r) => !ratingFilter || r.rating >= Number(ratingFilter))
      .sort((a, b) => (sort === 'rating' ? b.rating - a.rating : sort === 'downloads' ? b.downloads - a.downloads : b.uploadedAt.localeCompare(a.uploadedAt)));
  }, [resources, query, subject, fileType, dateFilter, ratingFilter, sort]);

  const reset = () => { setQuery(''); setSubject(''); setFileType(''); setDateFilter(''); setRatingFilter(''); };
  const hasFilters = Boolean(query || subject || fileType || dateFilter || ratingFilter);

  const download = (r: ResourceItem) => {
    setDownloading(r.id);
    window.setTimeout(() => {
      const content = `${r.title}\n\nAuteur : ${r.author}\nMatière : ${r.subject}\n\n${r.description}\n\n(Fichier de démonstration SkillSwap)`;
      const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${r.title.replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}.txt`;
      a.click();
      URL.revokeObjectURL(url);
      dispatch({ type: 'resource/download', id: r.id });
      setDownloaded((s) => new Set(s).add(r.id));
      setDownloading(null);
      notify(`« ${r.title} » téléchargé.`);
    }, 600);
  };

  const sel = (active: boolean) => cx('select select-sm w-full', active && 'border-brand-600 bg-brand-50 font-semibold text-brand-700');

  return (
    <>
      <PageHeader
        title="Ressources pédagogiques"
        subtitle="Cours, fiches et TP partagés par les étudiants de la communauté."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setAddOpen(true)}>
            <Plus className="size-4" aria-hidden="true" /> Ajouter une ressource
          </button>
        }
      />

      <div className="card-surface p-4">
        <div className="flex flex-col gap-3 2xl:flex-row">
          <label className="input w-full 2xl:max-w-md">
            <Search className="size-4 text-slate-400" aria-hidden="true" />
            <input type="search" placeholder="Rechercher un cours, une fiche, un auteur…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Rechercher une ressource" />
          </label>
          <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-4">
            <select className={sel(Boolean(subject))} value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Matière">
              <option value="">Toutes les matières</option>
              {subjectsList.map((s) => <option key={s}>{s}</option>)}
            </select>
            <select className={sel(Boolean(fileType))} value={fileType} onChange={(e) => setFileType(e.target.value as '' | ResourceFileType)} aria-label="Type de fichier">
              <option value="">Type de fichier</option>
              <option value="PDF">PDF</option>
              <option value="DOCX">DOCX / Word</option>
              <option value="PPTX">PPTX</option>
            </select>
            <select className={sel(Boolean(dateFilter))} value={dateFilter} onChange={(e) => setDateFilter(e.target.value as DateFilter)} aria-label="Date">
              <option value="">Date</option>
              <option value="7">7 derniers jours</option>
              <option value="30">30 derniers jours</option>
              <option value="90">3 derniers mois</option>
            </select>
            <select className={sel(Boolean(ratingFilter))} value={ratingFilter} onChange={(e) => setRatingFilter(e.target.value as RatingFilter)} aria-label="Note">
              <option value="">Note</option>
              <option value="4.5">4,5 et plus</option>
              <option value="4">4 et plus</option>
            </select>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500"><strong className="text-ink-900">{list.length}</strong> ressource{list.length > 1 ? 's' : ''}{hasFilters && <button type="button" className="link ml-2 text-brand-700" onClick={reset}>Effacer les filtres</button>}</p>
        <label className="flex items-center gap-2 text-sm text-slate-500">
          Trier par
          <select className="select select-sm w-auto" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            <option value="recent">Plus récentes</option>
            <option value="rating">Mieux notées</option>
            <option value="downloads">Plus téléchargées</option>
          </select>
        </label>
      </div>

      <div className="mt-3" aria-live="polite">
        {loading ? (
          <ListSkeleton count={4} lines={1} />
        ) : list.length === 0 ? (
          <EmptyState icon={SearchX} title="Aucune ressource trouvée" description="Modifiez vos filtres ou partagez la première ressource sur ce sujet." action={<button type="button" className="btn btn-primary btn-sm" onClick={() => setAddOpen(true)}>Ajouter une ressource</button>} />
        ) : (
          <ul className="space-y-3">
            {list.map((r) => {
              const style = FILE_STYLE[r.fileType];
              const Icon = style.icon;
              const isDl = downloading === r.id;
              const done = downloaded.has(r.id);
              return (
                <li key={r.id} className="card-surface flex flex-col gap-4 p-4 transition hover:border-brand-200 hover:shadow-lift sm:flex-row sm:items-center">
                  <span className={cx('grid size-14 shrink-0 place-items-center rounded-xl', style.tone)}>
                    <Icon className="size-7" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={cx('badge badge-sm border-0 font-bold', style.tone)}>{style.label}</span>
                      <span className="badge badge-sm border border-base-300 bg-base-100 text-slate-600">{r.subject}</span>
                    </div>
                    <h3 className="mt-1.5 font-bold text-ink-900">{r.title}</h3>
                    <p className="line-clamp-1 text-sm text-slate-500">{r.description}</p>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1"><User className="size-3.5" aria-hidden="true" />{r.author}</span>
                      <span>{r.pages} pages · {decimalFr(r.sizeMb)} Mo</span>
                      <span className="inline-flex items-center gap-1">
                        <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                        {r.rating > 0 ? decimalFr(r.rating) : 'Nouveau'}
                      </span>
                      <span className="inline-flex items-center gap-1"><Download className="size-3.5" aria-hidden="true" />{integerFr(r.downloads)}</span>
                      <span>{shortDate(r.uploadedAt)}</span>
                    </div>
                  </div>
                  <button type="button" className={cx('btn btn-sm', done ? 'btn-outline border-success text-success' : 'btn-primary')} onClick={() => download(r)} disabled={isDl} aria-label={`Télécharger ${r.title}`}>
                    {isDl ? <span className="loading loading-spinner loading-xs" /> : done ? <Check className="size-4" aria-hidden="true" /> : <Download className="size-4" aria-hidden="true" />}
                    {done ? 'Téléchargé' : 'Télécharger'}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <AddResourceModal open={addOpen} onClose={() => setAddOpen(false)} />
    </>
  );
};
