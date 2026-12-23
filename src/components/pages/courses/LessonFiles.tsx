import { useState } from 'react';
import { FileText, Paperclip, X } from 'lucide-react';
import type { Lesson, LessonFile } from '@/types/courses';
import { checkLessonFile, LESSON_FILE_EXTENSIONS, MAX_LESSON_FILES } from '@/domain/courses';
import { uploadFile } from '@/lib/api';

/** Ressources jointes à une vidéo, pendant la publication. */
export const LessonFiles = ({ lesson, onAdd, onRemove }: { lesson: Lesson; onAdd: (files: LessonFile[]) => void; onRemove: (id: string) => void }) => {
  const [problem, setProblem] = useState('');
  const [sending, setSending] = useState(false);

  const add = async (list: File[]) => {
    const added: LessonFile[] = [];
    const problems = lesson.files.length + list.length > MAX_LESSON_FILES ? [`${MAX_LESSON_FILES} ressources au maximum par vidéo.`] : [];
    setSending(true);
    for (const file of list.slice(0, MAX_LESSON_FILES - lesson.files.length)) {
      const bad = checkLessonFile(file.name, file.size);
      const stored = bad ? undefined : await uploadFile('lesson', file).catch((e: Error) => { problems.push(`${file.name} : ${e.message}`); });
      if (bad) problems.push(`${file.name} : ${bad}`);
      if (stored) added.push({ id: stored.id, name: file.name, size: file.size });
    }
    setSending(false);
    setProblem(problems.join(' '));
    if (added.length) onAdd(added);
  };

  return (
    <div className="flex w-full flex-wrap items-center gap-2 text-xs">
      {lesson.files.map((f) => (
        <span key={f.id} className="flex max-w-full items-center gap-1 rounded-md bg-base-100 px-2 py-1">
          <FileText className="size-3.5 shrink-0 text-brand-700" aria-hidden="true" /> <span className="truncate">{f.name}</span>
          <button type="button" className="btn btn-ghost btn-xs btn-square text-error" onClick={() => onRemove(f.id)} aria-label={`Retirer ${f.name}`}><X className="size-3.5" /></button>
        </span>
      ))}
      <label className="btn btn-ghost btn-xs text-brand-700">
        <Paperclip className="size-3.5" aria-hidden="true" /> {sending ? 'Envoi…' : 'Joindre une ressource (PDF, Word, archive)'}
        <input type="file" multiple disabled={sending} accept={LESSON_FILE_EXTENSIONS.map((e) => `.${e}`).join(',')} className="hidden" onChange={(e) => { void add(Array.from(e.target.files ?? [])); e.target.value = ''; }} aria-label={`Joindre des ressources à ${lesson.title}`} />
      </label>
      {problem && <p className="w-full font-medium text-error" role="alert">{problem}</p>}
    </div>
  );
};
