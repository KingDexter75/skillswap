import { Bell, CalendarDays, CheckCheck, Coins, Info, MessageCircle, Star, type LucideIcon } from 'lucide-react';
import type { NotificationItem } from '@/types/skillswap';
import { useAppData } from '@/context/AppData';
import { cx, relativeTime } from '@/lib/format';

const ICONS: Record<NotificationItem['kind'], LucideIcon> = {
  session: CalendarDays,
  message: MessageCircle,
  credit: Coins,
  review: Star,
  system: Info,
};

export const NotificationsMenu = () => {
  const { notifications: items, dispatch } = useAppData();
  const unread = items.filter((n) => !n.read).length;
  const markRead = (id?: string) => dispatch({ type: 'notification/read', id });

  return (
    <div className="dropdown dropdown-end">
      <button type="button" tabIndex={0} className="btn btn-ghost btn-circle btn-sm relative" aria-label={`Notifications, ${unread} non lues`}>
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid size-4 place-items-center rounded-full bg-error text-[10px] font-bold text-white">{unread}</span>
        )}
      </button>
      <div tabIndex={0} className="dropdown-content z-40 mt-3 w-[22rem] max-w-[calc(100vw-2rem)] rounded-xl border border-base-300 bg-base-100 shadow-lift">
        <div className="flex items-center justify-between border-b border-base-300 px-4 py-3">
          <p className="font-bold text-ink-900">Notifications</p>
          <button type="button" className="btn btn-ghost btn-xs text-brand-700" onClick={() => markRead()} disabled={unread === 0}>
            <CheckCheck className="size-3.5" aria-hidden="true" /> Tout marquer comme lu
          </button>
        </div>
        {items.length === 0 && <p className="px-4 py-6 text-center text-sm text-slate-500">Aucune notification.</p>}
        <ul className="max-h-80 overflow-y-auto py-1">
          {items.map((n) => {
            const Icon = ICONS[n.kind];
            return (
              <li key={n.id}>
                <button type="button" className={cx('flex w-full gap-3 px-4 py-3 text-left transition hover:bg-base-200', !n.read && 'bg-brand-50/60')} onClick={() => markRead(n.id)}>
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-100 text-brand-700">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 text-sm font-semibold text-ink-900">
                      {n.title}
                      {!n.read && <span className="size-2 rounded-full bg-brand-600" aria-label="non lue" />}
                    </span>
                    <span className="block text-xs text-slate-500">{n.body}</span>
                    <span className="mt-0.5 block text-[11px] text-slate-400">{relativeTime(n.minutesAgo)}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};
