import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, WifiOff } from 'lucide-react';
import type { usePage } from '@/hooks/usePage';
import type { Page } from '@/types/skillswap';
import { EmptyState } from './EmptyState';
import { ListSkeleton } from './Skeleton';

interface Props<T> {
  list: Omit<ReturnType<typeof usePage<T>>, 'data'> & { data: Page<T> | null };
  empty: ReactNode;
  children: (items: T[]) => ReactNode;
}

/** États d'une liste paginée : chargement, échec, vide, contenu. */
export const PagedList = <T,>({ list: { data, failed, page, setPage, reload }, empty, children }: Props<T>) => {
  if (failed) {
    return (
      <div className="p-6">
        <EmptyState icon={WifiOff} title="La liste n'a pas pu être chargée" description="Vérifiez votre connexion, puis réessayez."
          action={<button type="button" className="btn btn-primary btn-sm" onClick={reload}><RotateCcw className="size-4" aria-hidden="true" /> Réessayer</button>} />
      </div>
    );
  }
  if (!data) return <div className="p-4"><ListSkeleton /></div>;
  if (data.total === 0) return <div className="p-6">{empty}</div>;
  return (
    <>
      <div className="overflow-x-auto">{children(data.items)}</div>
      {data.pages > 1 && (
        <nav className="flex items-center justify-between gap-3 border-t border-base-300 p-3 text-sm text-slate-600" aria-label="Pages">
          <button type="button" className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft className="size-4" aria-hidden="true" /> Précédent</button>
          <span aria-live="polite">Page {page} sur {data.pages}</span>
          <button type="button" className="btn btn-ghost btn-sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Suivant <ChevronRight className="size-4" aria-hidden="true" /></button>
        </nav>
      )}
    </>
  );
};
