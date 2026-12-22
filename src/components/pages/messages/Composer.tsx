import { useRef, useState, type FormEvent } from 'react';
import { Paperclip, Send, Video } from 'lucide-react';
import { uploadFile } from '@/lib/api';
import type { Attachment } from '@/types/skillswap';
import { ACCEPTED_ATTACHMENTS, checkAttachment, VISIO_PREFIX } from '@/domain/attachments';

interface ComposerProps {
  conversationId: string;
  onSend: (text: string, attachment?: Attachment) => Promise<boolean>;
}

export const Composer = ({ conversationId, onSend }: ComposerProps) => {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setDraft('');
    // Message non envoyé : son texte revient dans le champ, sauf si un autre y est déjà en cours d'écriture.
    if (!(await onSend(draft.trim().slice(0, 2000)))) setDraft((current) => current || draft);
  };

  const attach = async (file: File | undefined) => {
    if (!file) return;
    const checked = checkAttachment(file.name, file.size);
    if ('error' in checked) return setError(checked.error);
    setError('');
    if (fileRef.current) fileRef.current.value = '';
    try {
      const { url } = await uploadFile('attachment', file);
      await onSend('', { name: file.name, size: file.size, kind: checked.kind, url });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="border-t border-base-300 p-3">
      {error && <p className="mb-2 text-xs font-medium text-error" role="alert">{error}</p>}
      <div className="flex gap-2">
        <input ref={fileRef} type="file" accept={ACCEPTED_ATTACHMENTS} className="hidden" onChange={(e) => void attach(e.target.files?.[0])} aria-label="Joindre un fichier" />
        <button type="button" className="btn btn-ghost btn-square" onClick={() => fileRef.current?.click()} aria-label="Joindre un fichier (PDF, image, document)">
          <Paperclip className="size-4" />
        </button>
        <button type="button" className="btn btn-ghost btn-square" onClick={() => void onSend(`${VISIO_PREFIX}${conversationId}`)} aria-label="Partager le lien de visioconférence">
          <Video className="size-4" />
        </button>
        <input className="input flex-1" placeholder="Écrire un message…" value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Votre message" />
        <button type="submit" className="btn btn-primary btn-square" disabled={!draft.trim()} aria-label="Envoyer">
          <Send className="size-4" />
        </button>
      </div>
    </form>
  );
};
