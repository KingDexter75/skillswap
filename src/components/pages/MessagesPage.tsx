import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Flag, MessageSquare, SquarePen } from 'lucide-react';
import type { Attachment, ChatMessage } from '@/types/skillswap';
import { MESSAGE_PAGE } from '@/domain/attachments';
import { fetchMessagesBefore } from '@/lib/api';
import { uid, useAppData } from '@/context/AppData';
import { PageHeader } from '@/components/ui/PageHeader';
import { Avatar } from '@/components/ui/Avatar';
import { useToast } from '@/components/ui/Toast';
import { EmptyState } from '@/components/ui/EmptyState';
import { NewConversationModal } from '@/components/modals/NewConversationModal';
import { ReportModal } from '@/components/modals/ReportModal';
import { cx, relativeTime } from '@/lib/format';
import { MessageBubble } from './messages/MessageBubble';
import { Composer } from './messages/Composer';

export const MessagesPage = ({ partnerId = '' }: { partnerId?: string }) => {
  const { conversations, peers, dispatch } = useAppData();
  const [partner, setPartner] = useState(partnerId || conversations[0]?.partnerId);
  const [newId, setNewId] = useState(() => uid('cv'));
  const [mobileThread, setMobileThread] = useState(Boolean(partnerId));
  const [picking, setPicking] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [history, setHistory] = useState<{ id: string; messages: ChatMessage[]; complete: boolean }>();
  const { notify } = useToast();
  const endRef = useRef<HTMLDivElement>(null);
  const known = conversations.find((c) => c.partnerId === partner);
  const peer = peers.find((p) => p.id === partner);
  // La discussion n'existe pour l'autre qu'au premier message : on ne lui en montre pas une vide.
  const fresh = !known && peer ? { id: newId, partnerId: peer.id, name: peer.shortName, initials: peer.initials, lastMessage: '', minutesAgo: 0, unread: 0, messages: [] } : null;
  const active = known ?? fresh ?? conversations[0] ?? null;
  const latest = active?.messages ?? [];
  const lastId = latest.at(-1)?.id;
  // L'historique chargé s'arrête là où commencent les derniers messages ; s'ils ne se touchent plus, il est ignoré.
  const joint = history && history.id === active?.id ? history.messages.findIndex((m) => m.id === latest[0]?.id) : -1;
  const messages = joint < 0 ? latest : [...history!.messages.slice(0, joint), ...latest];
  const hasOlder = joint < 0 ? latest.length >= MESSAGE_PAGE : !history!.complete;

  const loadOlder = async () => {
    try {
      const older = await fetchMessagesBefore(active!.id, messages[0]!.id);
      setHistory({ id: active!.id, messages: [...older, ...messages], complete: older.length < MESSAGE_PAGE });
    } catch (e) {
      notify((e as Error).message, 'error');
    }
  };

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' });
    if (active?.unread) void dispatch({ type: 'conversation/read', id: active.id });
  }, [lastId, active?.unread, active?.id, dispatch]);

  const open = (id: string) => {
    setPartner(id);
    setNewId(uid('cv'));
    setMobileThread(true);
    setPicking(false);
  };

  const send = async (text: string, attachment?: Attachment): Promise<boolean> => {
    if (!active) return false;
    if (fresh && !(await dispatch({ type: 'conversation/open', conversation: fresh }))) return false;
    const time = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    return dispatch({ type: 'message/send', conversationId: active.id, message: { id: uid('ms'), fromMe: true, text, time, attachment } });
  };

  return (
    <>
      <PageHeader title="Messages" subtitle="Discutez avec vos partenaires avant et après vos séances." />
      <div className="card-surface grid h-[calc(100dvh-16rem)] lg:h-[calc(100dvh-13rem)] min-h-[28rem] overflow-hidden md:grid-cols-[18rem_1fr]">
        <aside className={cx('overflow-y-auto border-r border-base-300', mobileThread && 'hidden md:block')} aria-label="Conversations">
          <div className="flex items-center justify-between border-b border-base-300 px-4 py-2">
            <h2 className="text-sm font-bold text-ink-900">Discussions</h2>
            <button type="button" className="btn btn-ghost btn-sm btn-square text-brand-700" onClick={() => setPicking(true)} aria-label="Nouvelle discussion" title="Nouvelle discussion"><SquarePen className="size-5" aria-hidden="true" /></button>
          </div>
          {conversations.length === 0 && <p className="p-4 text-sm text-slate-600">Aucune conversation. Choisissez un étudiant avec l’icône ci-dessus.</p>}
          <ul className="divide-y divide-base-300">
            {conversations.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => open(c.partnerId)} className={cx('flex w-full items-center gap-3 p-4 text-left transition hover:bg-base-200', c.id === active?.id && 'bg-brand-50')} aria-current={c.id === active?.id ? 'true' : undefined}>
                  <Avatar initials={c.initials} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink-900">{c.name}</span>
                      <span className="text-xs text-slate-600">{relativeTime(c.minutesAgo)}</span>
                    </span>
                    <span className="block truncate text-xs text-slate-600">{c.lastMessage}</span>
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
                <Avatar initials={active.initials} size="sm" />
                <p className="flex-1 font-semibold text-ink-900">{active.name}</p>
                <button type="button" className="btn btn-ghost btn-xs text-slate-500" onClick={() => setReporting(true)}>
                  <Flag className="size-3.5" aria-hidden="true" /> Signaler
                </button>
              </header>
              <div className="flex-1 space-y-3 overflow-y-auto bg-base-200/50 p-4">
                {fresh && <p className="text-center text-sm text-slate-600">Votre premier message à {fresh.name}</p>}
                {hasOlder && <p className="text-center"><button type="button" className="btn btn-ghost btn-xs" onClick={() => void loadOlder()}>Afficher les messages précédents</button></p>}
                {messages.map((m) => <MessageBubble key={m.id} message={m} />)}
                <div ref={endRef} />
              </div>
              <Composer key={active.id} onSend={send} />
            </>
          ) : (
            <div className="grid flex-1 place-items-center p-6">
              <EmptyState icon={MessageSquare} title="Aucune conversation" description="Sélectionnez une conversation pour l'afficher." />
            </div>
          )}
        </section>
      </div>
      {picking && <NewConversationModal onPick={open} onClose={() => setPicking(false)} />}
      {reporting && active && <ReportModal target={`Conversation avec ${active.name}`} onClose={() => setReporting(false)} />}
    </>
  );
};
