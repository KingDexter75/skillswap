import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/** Découpe en pages une liste déjà chargée. Changer `filter` ramène à la première page. */
export const usePager = <T,>(list: T[], size: number, filter = '') => {
  const [position, setPosition] = useState({ filter, page: 1 });
  const pages = Math.max(1, Math.ceil(list.length / size));
  const page = position.filter === filter ? Math.min(position.page, pages) : 1;
  return { shown: list.slice((page - 1) * size, page * size), page, pages, setPage: (next: number) => setPosition({ filter, page: next }) };
};

interface Props { page: number; pages: number; setPage: (page: number) => void; label?: string }

export const Pager = ({ page, pages, setPage, label = 'Pages' }: Props) => {
  if (pages <= 1) return null;
  const go = (next: number, button: HTMLElement) => {
    setPage(next);
    // Sans cela, on resterait en bas de la nouvelle page.
    button.closest('nav')?.parentElement?.scrollIntoView?.();
  };
  return (
    <nav className="mt-4 flex items-center justify-between gap-3 border-t border-base-300 p-3 text-sm text-slate-600" aria-label={label}>
      <button type="button" className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={(e) => go(page - 1, e.currentTarget)}><ChevronLeft className="size-4" aria-hidden="true" /> Précédent</button>
      <span aria-live="polite">Page {page} sur {pages}</span>
      <button type="button" className="btn btn-ghost btn-sm" disabled={page >= pages} onClick={(e) => go(page + 1, e.currentTarget)}>Suivant <ChevronRight className="size-4" aria-hidden="true" /></button>
    </nav>
  );
};
