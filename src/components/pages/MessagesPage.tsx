import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, MessageSquare, Send } from 'lucide-react';
import type { ConversationItem } from '@/types/skillswap';
import { conversations as initialConversations } from '@/data/mockData';
import { PageHeader } from '@/components/ui/PageHeader';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { cx, relativeTime } from '@/lib/format';

export const MessagesPage = () => {
  const [convs, setConvs] = useState<ConversationItem[]>(initialConversations);
  const [activeId, setActiveId] = useState<string | null>(initialConversations[0]?.id ?? null);
  const [mobileThread, setMobileThread] = useState(false);
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  const active = convs.find((c) => c.id === activeId) ?? null;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [active?.messages.length, activeId]);

  const open = (id: string) => {
    setActiveId(id);
    setMobileThread(true);
    setConvs((list) => list.map((c) => (c.id === id ? { ...c, unread: 0 } : c)));
  };

  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !active) return;
    const time = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    setConvs((list) =>
      list.map((c) =>
        c.id === active.id
          ? { ...c, lastMessage: text, minutesAgo: 0, messages: [...c.messages, { id: `m-${Date.now()}`, fromMe: true, text, time }] }
          : c,
      ),
    );
    setDraft('');
  };

  return (
    <>
      <PageHeader title="Messages" subtitle="Échangez avec vos partenaires de tutorat." />
      <div className="card-surface grid h-[calc(100vh-13rem)] min-h-[28rem] overflow-hidden md:grid-cols-[18rem_1fr]">
        <aside className={cx('border-r border-base-300', mobileThread && 'hidden md:block')} aria-label="Conversations">
          <ul className="divide-y divide-base-300 overflow-y-auto">
            {convs.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => open(c.id)} className={cx('flex w-full items-center gap-3 p-4 text-left transition hover:bg-base-200', c.id === activeId && 'bg-brand-50')} aria-current={c.id === activeId ? 'true' : undefined}>
                  <Avatar initials={c.initials} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink-900">{c.name}</span>
                      <span className="text-[11px] text-slate-400">{relativeTime(c.minutesAgo)}</span>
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
                <p className="font-semibold text-ink-900">{active.name}</p>
              </header>
              <div className="flex-1 space-y-3 overflow-y-auto bg-base-200/50 p-4">
                {active.messages.map((m) => (
                  <div key={m.id} className={cx('chat', m.fromMe ? 'chat-end' : 'chat-start')}>
                    <div className={cx('chat-bubble text-sm', m.fromMe ? 'bg-brand-700 text-white' : 'border border-base-300 bg-base-100 text-ink-900')}>{m.text}</div>
                    <div className="chat-footer mt-0.5 text-[11px] text-slate-400">{m.time}</div>
                  </div>
                ))}
                <div ref={endRef} />
              </div>
              <form onSubmit={send} className="flex gap-2 border-t border-base-300 p-3">
                <input className="input flex-1" placeholder="Écrire un message…" value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Votre message" />
                <button type="submit" className="btn btn-primary btn-square" disabled={!draft.trim()} aria-label="Envoyer">
                  <Send className="size-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="grid flex-1 place-items-center p-6">
              <EmptyState icon={MessageSquare} title="Aucune conversation" description="Sélectionnez une conversation pour l'afficher." />
            </div>
          )}
        </section>
      </div>
    </>
  );
};
