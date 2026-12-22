import { cx } from '@/lib/format';

export interface TabItem<T extends string> {
  id: T;
  label: string;
  count?: number;
}

interface TabsProps<T extends string> {
  items: TabItem<T>[];
  active: T;
  onChange: (id: T) => void;
  ariaLabel: string;
}

export const Tabs = <T extends string>({ items, active, onChange, ariaLabel }: TabsProps<T>) => (
  <div role="tablist" aria-label={ariaLabel} className="flex flex-wrap border-b sm:flex-nowrap sm:gap-1 sm:overflow-x-auto sm:overflow-y-hidden border-base-300">
    {items.map((tab) => {
      const selected = tab.id === active;
      return (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={selected}
          onClick={() => onChange(tab.id)}
          className={cx(
            '-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 sm:px-4 py-2.5 text-sm font-semibold transition',
            selected ? 'border-brand-700 text-brand-700' : 'border-transparent text-slate-500 hover:text-ink-900',
          )}
        >
          {tab.label}
          {tab.count !== undefined && (
            <span className={cx('badge badge-sm border-0', selected ? 'bg-brand-700 text-white' : 'bg-base-200 text-slate-600')}>
              {tab.count}
            </span>
          )}
        </button>
      );
    })}
  </div>
);
