import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}

export const EmptyState = ({ icon: Icon, title, description, action }: EmptyStateProps) => (
  <div className="card-surface flex flex-col items-center px-6 py-12 text-center">
    <span className="grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-700">
      <Icon className="size-6" aria-hidden="true" />
    </span>
    <h3 className="mt-4 text-base font-bold text-ink-900">{title}</h3>
    <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);
