import type { LucideIcon } from 'lucide-react';

export interface QuickAction {
  label: string;
  description: string;
  icon: LucideIcon;
  tone: string;
  onClick: () => void;
}

export const QuickActions = ({ actions }: { actions: QuickAction[] }) => (
  <section aria-labelledby="quick-actions-title" className="mt-8">
    <h2 id="quick-actions-title" className="mb-4 text-lg font-bold text-ink-900">Actions rapides</h2>
    <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {actions.map(({ label, description, icon: Icon, tone, onClick }) => (
        <button key={label} type="button" onClick={onClick} className="card-surface flex cursor-pointer items-center gap-3 p-3 text-left transition-colors hover:border-brand-500 hover:bg-brand-50 sm:flex-col sm:items-start sm:p-4">
          <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${tone}`}>
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-sm font-bold text-ink-900">{label}</span>
            <span className="block text-xs text-slate-500">{description}</span>
          </span>
        </button>
      ))}
    </div>
  </section>
);
