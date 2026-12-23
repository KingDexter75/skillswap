import { useState } from 'react';
import { ImagePlus } from 'lucide-react';
import type { Course } from '@/types/courses';
import { uploadCover } from '@/lib/api';
import { CourseCover } from './CourseCover';

/** Image de présentation de la formation. Sans image, une couverture colorée est utilisée. */
export const CoverField = ({ course, onChange }: { course: Pick<Course, 'id' | 'topic' | 'title' | 'coverUrl'>; onChange: (url?: string) => void }) => {
  const [problem, setProblem] = useState('');
  const [sending, setSending] = useState(false);
  const pick = async (image?: File) => {
    if (!image) return;
    setSending(true);
    setProblem('');
    await uploadCover(image).then(onChange, (e: Error) => setProblem(e.message));
    setSending(false);
  };
  return (
    <section className="card-surface mb-4 flex flex-wrap items-center gap-4 p-4" aria-label="Image de couverture">
      <div className="w-56 max-w-full overflow-hidden rounded-lg"><CourseCover course={course} /></div>
      <div className="min-w-0 flex-1 basis-56">
        <p className="font-semibold text-ink-900">Image de couverture</p>
        <p className="mt-0.5 text-sm text-slate-600">Elle présente votre formation dans le catalogue. JPG, PNG ou WebP, recadrée au format 16/9.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <label className="btn btn-outline btn-sm border-base-300">
            <ImagePlus className="size-4" aria-hidden="true" /> {sending ? 'Envoi…' : course.coverUrl ? 'Changer l’image' : 'Choisir une image'}
            <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" disabled={sending} onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ''; }} aria-label="Choisir l’image de couverture" />
          </label>
          {course.coverUrl && <button type="button" className="btn btn-ghost btn-sm text-error" onClick={() => onChange(undefined)}>Retirer</button>}
        </div>
        {problem && <p className="mt-2 text-sm font-medium text-error" role="alert">{problem}</p>}
      </div>
    </section>
  );
};
