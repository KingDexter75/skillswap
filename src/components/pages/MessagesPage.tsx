import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Flag, MessageSquare } from 'lucide-react';
import type { Attachment } from '@/types/skillswap';
import { uid, useAppData } from '@/context/AppData';
import { usePartner } from '@/hooks/usePartner';
import { PageHeader } from '@/components/ui/PageHeader';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { ReportModal } from '@/components/modals/ReportModal';
import { cx, relativeTime } from '@/lib/format';
import { MessageBubble } from './messages/MessageBubble';
import { Composer } from './messages/Composer';

export const MessagesPage = () => {
  const { conversations, dispatch } = useAppData();
  const partner = usePartner();
  const [activeId, setActiveId] = useState<string | null>(conversations[0]?.id ?? null);
  const [mobileThread, setMobileThread] = useState(false);
  const [reporting, setReporting] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const active = conversations.find((c) => c.id === activeId) ?? null;

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' });
    if (active?.unread) dispatch({ type: 'conversation/read', id: active.id });
  }, [active?.messages.length, active?.unread, active?.id, dispatch]);

  const send = (text: string, attachment?: Attachment) => {
    if (!active) return;
    const time = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    dispatch({ type: 'message/send', conversationId: active.id, message: { id: uid('m'), fromMe: true, text, time, attachment } });
    partner.reply(active.id, active.name);
  };

  return (
    <>
      <PageHeader title="Messages" subtitle="Discutez avec vos partenaires avant et après vos séances." />
      <div className="card-surface grid h-[calc(100dvh-16rem)] lg:h-[calc(100dvh-13rem)] min-h-[28rem] overflow-hidden md:grid-cols-[18rem_1fr]">
        <aside className={cx('overflow-y-auto border-r border-base-300', mobileThread && 'hidden md:block')} aria-label="Conversations">
          {conversations.length === 0 && <p className="p-4 text-sm text-slate-500">Aucune conversation. Réservez une séance pour contacter un partenaire.</p>}
          <ul className="divide-y divide-base-300">
            {conversations.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => { setActiveId(c.id); setMobileThread(true); }} className={cx('flex w-full items-center gap-3 p-4 text-left transition hover:bg-base-200', c.id === activeId && 'bg-brand-50')} aria-current={c.id === activeId ? 'true' : undefined}>
                  <Avatar initials={c.initials} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink-900">{c.name}</span>
                      <span className="text-xs text-slate-500">{relativeTime(c.minutesAgo)}</span>
                    </span>
                    <span className="block truncate text-xs text-slate-500">{c.lastMessage}</span>
                  </span>
                  {c.unread > 0 && <span className="badge badge-sm border-0 bg-brand-700 font-bold text-white">{c.unread}</span>}
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <section className={cx('flex min-h-0 flex-col', !mobileThread && 'hidden md:flex')} aria-label="Fil de discussion">
          {active ? (
            <>
              <header className="flex items-center gap-3 border-b border-base-300 px-4 py-3">
                <button type="button" className="btn btn-ghost btn-sm btn-square md:hidden" onClick={() => setMobileThread(false)} aria-label="Retour aux conversations">
                  <ArrowLeft className="size-4" />
                </button>
                <Avatar initials={active.initials} size="sm" online />
                <p className="flex-1 font-semibold text-ink-900">{active.name}</p>
                <button type="button" className="btn btn-ghost btn-xs text-slate-500" onClick={() => setReporting(true)}>
                  <Flag className="size-3.5" aria-hidden="true" /> Signaler
                </button>
              </header>
              <div className="flex-1 space-y-3 overflow-y-auto bg-base-200/50 p-4">
                {active.messages.map((m) => <MessageBubble key={m.id} message={m} />)}
                <div ref={endRef} />
              </div>
              <Composer conversationId={active.id} onSend={send} />
            </>
          ) : (
            <div className="grid flex-1 place-items-center p-6">
              <EmptyState icon={MessageSquare} title="Aucune conversation" description="Sélectionnez une conversation pour l'afficher." />
            </div>
          )}
        </section>
      </div>
      {reporting && active && <ReportModal target={`Conversation avec ${active.name}`} onClose={() => setReporting(false)} />}
    </>
  );
};
