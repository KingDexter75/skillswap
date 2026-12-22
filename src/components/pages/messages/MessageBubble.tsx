import { FileText, Image as ImageIcon, Paperclip, Video } from 'lucide-react';
import type { ChatMessage } from '@/types/skillswap';
import { VISIO_PREFIX } from '@/domain/attachments';
import { cx } from '@/lib/format';

const ICON = { pdf: FileText, image: ImageIcon, document: Paperclip } as const;

export const MessageBubble = ({ message }: { message: ChatMessage }) => {
  const { attachment: a, text, fromMe } = message;
  const Icon = a ? ICON[a.kind] : null;
  const isVisio = text.startsWith(VISIO_PREFIX);
  return (
    <div className={cx('chat', fromMe ? 'chat-end' : 'chat-start')}>
      <div className={cx('chat-bubble text-sm', fromMe ? 'bg-brand-700 text-white' : 'border border-base-300 bg-base-100 text-ink-900')}>
        {a && Icon && (
          <div className="mb-1">
            {a.kind === 'image' && a.url ? (
              // Hauteur réservée : la conversation ne saute pas quand l'image arrive.
              <img src={a.url} alt={a.name} loading="lazy" decoding="async" className="h-48 max-w-full rounded-lg object-contain" />
            ) : (
              <a href={a.url} download={a.name} className={cx('flex items-center gap-2 rounded-lg p-2', fromMe ? 'bg-white/15' : 'bg-base-200')}>
                <Icon className="size-5 shrink-0" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{a.name}</span>
                  <span className="block text-xs opacity-75">{a.kind.toUpperCase()} · {(a.size / 1024).toFixed(0)} Ko</span>
                </span>
              </a>
            )}
          </div>
        )}
        {isVisio ? (
          <a href={text} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold underline">
            <Video className="size-4" aria-hidden="true" /> Rejoindre la salle de visioconférence
          </a>
        ) : (
          text
        )}
      </div>
      <div className="chat-footer mt-0.5 text-xs text-slate-500">{message.time}</div>
    </div>
  );
};
