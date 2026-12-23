import type { ChatMessage } from '@/types/skillswap';
import { VisioAccess } from '@/components/ui/VisioAccess';
import { useAppData } from '@/context/AppData';
import { VISIO_LINK } from '@/domain/visio';
import { cx } from '@/lib/format';
import { AttachmentCard } from './AttachmentCard';

export const MessageBubble = ({ message }: { message: ChatMessage }) => {
  const { attachment, text, fromMe } = message;
  const { sessions } = useAppData();
  const sessionId = VISIO_LINK.exec(text)?.[1];
  const visio = sessions.find((s) => s.id === sessionId);
  return (
    <div className={cx('chat', fromMe ? 'chat-end' : 'chat-start')}>
      <div className={cx('chat-bubble text-sm', fromMe ? 'bg-brand-700 text-white' : 'border border-base-300 bg-base-100 text-ink-900')}>
        {attachment && <AttachmentCard file={attachment} fromMe={fromMe} />}
        {visio ? text.replace(VISIO_LINK, '') : text}
        {visio && <div className="mt-2 font-semibold"><VisioAccess session={visio} /></div>}
      </div>
      <div className="chat-footer mt-0.5 text-xs text-slate-500">{message.time}</div>
    </div>
  );
};
