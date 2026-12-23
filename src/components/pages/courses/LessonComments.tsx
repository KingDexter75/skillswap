import { useState, type FormEvent } from 'react';
import { Flag, MessageSquare, Trash2 } from 'lucide-react';
import type { LessonComment } from '@/types/courses';
import { uid } from '@/context/AppData';
import { usePage } from '@/hooks/usePage';
import { deleteComment, sendComment } from '@/lib/api';
import { ME } from '@/lib/me';
import { shortDate } from '@/lib/format';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { PagedList } from '@/components/ui/PagedList';
import { useToast } from '@/components/ui/Toast';
import { ReportModal } from '@/components/modals/ReportModal';

export const LessonComments = ({ lessonId }: { lessonId: string }) => {
  const { notify } = useToast();
  const list = usePage<LessonComment>(`/lessons/${lessonId}/comments`, {});
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [reported, setReported] = useState<string | null>(null);

  const run = (work: Promise<unknown>, done: () => void) => work.then(() => { done(); list.reload(); }, (e: Error) => notify(e.message, 'error'));
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSending(true);
    await run(sendComment(lessonId, uid('cm'), text.trim()), () => { setText(''); list.setPage(1); });
    setSending(false);
  };

  return (
    <div className="space-y-4">
      <form onSubmit={(e) => void submit(e)}>
        <textarea className="textarea h-20 w-full" maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Posez une question ou donnez votre avis sur cette vidéo" aria-label="Votre commentaire" />
        <div className="mt-2 text-right"><button type="submit" className="btn btn-primary btn-sm" disabled={sending || !text.trim()}>Commenter</button></div>
      </form>
      <PagedList list={list} empty={<EmptyState icon={MessageSquare} title="Aucun commentaire" description="Soyez le premier à réagir à cette vidéo." />}>
        {(comments) => (
          <ul className="divide-y divide-base-300">
            {comments.map((c) => (
              <li key={c.id} className="flex gap-3 py-3">
                <Avatar initials={c.authorInitials} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm"><span className="font-semibold text-ink-900">{c.author}</span> <span className="text-slate-600">· {shortDate(c.date)}</span></p>
                  <p className="mt-0.5 whitespace-pre-line break-words text-sm text-slate-700">{c.text}</p>
                </div>
                {c.authorId === ME
                  ? <button type="button" className="btn btn-ghost btn-sm btn-square text-error" onClick={() => void run(deleteComment(c.id), () => notify('Commentaire supprimé.'))} aria-label="Supprimer mon commentaire"><Trash2 className="size-4" /></button>
                  : <button type="button" className="btn btn-ghost btn-sm btn-square" onClick={() => setReported(c.author)} aria-label={`Signaler le commentaire de ${c.author}`}><Flag className="size-4" /></button>}
              </li>
            ))}
          </ul>
        )}
      </PagedList>
      {reported && <ReportModal target={reported} onClose={() => setReported(null)} />}
    </div>
  );
};
