import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2, Upload } from 'lucide-react';
import type { CourseSection, Lesson, LessonFile } from '@/types/courses';
import { checkDuration, checkVideoFile } from '@/domain/courses';
import { uid } from '@/context/AppData';
import { uploadFile } from '@/lib/api';
import { readVideoDuration } from '@/lib/video';
import { durationLabel } from '@/lib/format';
import { LessonFiles } from './LessonFiles';

interface Props {
  sections: CourseSection[];
  onChange: (sections: CourseSection[] | ((now: CourseSection[]) => CourseSection[])) => void;
}

const move = <T,>(list: T[], from: number, to: number): T[] => {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  next.splice(to, 0, next.splice(from, 1)[0]!);
  return next;
};

export const CurriculumEditor = ({ sections, onChange }: Props) => {
  const [errors, setErrors] = useState<string[]>([]);
  const [sending, setSending] = useState('');
  const update = (i: number, change: Partial<CourseSection>) => onChange(sections.map((s, k) => (k === i ? { ...s, ...change } : s)));
  const setLesson = (i: number, j: number, change: Partial<Lesson>) => update(i, { lessons: sections[i]!.lessons.map((l, k) => (k === j ? { ...l, ...change } : l)) });

  // Pendant un envoi, le programme peut changer : on repart de sa dernière version.
  const editFiles = (lessonId: string, change: (files: LessonFile[]) => LessonFile[]) =>
    onChange((now) => now.map((s) => ({ ...s, lessons: s.lessons.map((l) => (l.id === lessonId ? { ...l, files: change(l.files) } : l)) })));

  const addVideos = async (i: number, files: FileList | null) => {
    const target = sections[i]!.id;
    const added: Lesson[] = [];
    const problems: string[] = [];
    for (const file of Array.from(files ?? [])) {
      const badFile = checkVideoFile(file.name, file.size);
      const seconds = badFile ? Number.NaN : await readVideoDuration(file);
      const bad = badFile ?? checkDuration(seconds);
      if (bad) {
        problems.push(`${file.name} : ${bad}`);
        continue;
      }
      setSending(file.name);
      const stored = await uploadFile('video', file).catch((e: Error) => { problems.push(`${file.name} : ${e.message}`); });
      if (stored) added.push({ id: uid('ls'), title: file.name.replace(/\.[^.]+$/, ''), seconds: Math.max(1, Math.round(seconds)), src: stored.url, preview: false, likes: 0, dislikes: 0, files: [] });
    }
    setSending('');
    setErrors(problems);
    if (added.length) onChange((now) => now.map((s) => (s.id === target ? { ...s, lessons: [...s.lessons, ...added] } : s)));
  };

  return (
    <div className="space-y-4">
      {errors.length > 0 && (
        <ul className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">{errors.map((e) => <li key={e}>{e}</li>)}</ul>
      )}
      {sending && <p className="flex items-center gap-2 text-sm text-slate-600" role="status"><span className="loading loading-spinner loading-sm" aria-hidden="true" /> Envoi de {sending}…</p>}
      {sections.map((s, i) => (
        <section key={s.id} className="card-surface p-4" aria-label={`Section ${i + 1}`}>
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-sm font-bold text-slate-500">Section {i + 1}</span>
            <input className="input input-sm flex-1" value={s.title} placeholder="Titre de la section" onChange={(e) => update(i, { title: e.target.value })} aria-label={`Titre de la section ${i + 1}`} />
            <button type="button" className="btn btn-ghost btn-sm btn-square" onClick={() => onChange(move(sections, i, i - 1))} aria-label="Monter la section"><ArrowUp className="size-4" /></button>
            <button type="button" className="btn btn-ghost btn-sm btn-square" onClick={() => onChange(move(sections, i, i + 1))} aria-label="Descendre la section"><ArrowDown className="size-4" /></button>
            <button type="button" className="btn btn-ghost btn-sm btn-square text-error" onClick={() => onChange(sections.filter((_, k) => k !== i))} aria-label="Supprimer la section"><Trash2 className="size-4" /></button>
          </div>
          <ul className="mt-3 space-y-2">
            {s.lessons.map((l, j) => (
              <li key={l.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-base-200 p-2">
                <input className="input input-sm min-w-40 flex-1" value={l.title} onChange={(e) => setLesson(i, j, { title: e.target.value })} aria-label={`Titre de la vidéo ${j + 1}`} />
                <span className="text-xs text-slate-500">{durationLabel(l.seconds)}</span>
                <label className="flex items-center gap-1 text-xs"><input type="checkbox" className="checkbox checkbox-xs" checked={l.preview} onChange={(e) => setLesson(i, j, { preview: e.target.checked })} /> Aperçu gratuit</label>
                <button type="button" className="btn btn-ghost btn-xs btn-square" onClick={() => update(i, { lessons: move(s.lessons, j, j - 1) })} aria-label="Monter la vidéo"><ArrowUp className="size-3.5" /></button>
                <button type="button" className="btn btn-ghost btn-xs btn-square" onClick={() => update(i, { lessons: move(s.lessons, j, j + 1) })} aria-label="Descendre la vidéo"><ArrowDown className="size-3.5" /></button>
                <button type="button" className="btn btn-ghost btn-xs btn-square text-error" onClick={() => update(i, { lessons: s.lessons.filter((_, k) => k !== j) })} aria-label={`Supprimer ${l.title}`}><Trash2 className="size-3.5" /></button>
                <LessonFiles lesson={l} onAdd={(files) => editFiles(l.id, (now) => [...now, ...files])} onRemove={(id) => editFiles(l.id, (now) => now.filter((f) => f.id !== id))} />
              </li>
            ))}
          </ul>
          <label className="btn btn-outline btn-sm mt-3 border-dashed border-base-300">
            <Upload className="size-4" aria-hidden="true" /> Ajouter des vidéos (MP4, WebM, 30 min max chacune)
            <input type="file" accept="video/mp4,video/webm" multiple className="hidden" onChange={(e) => { void addVideos(i, e.target.files); e.target.value = ''; }} aria-label={`Ajouter des vidéos à la section ${i + 1}`} />
          </label>
        </section>
      ))}
      <button type="button" className="btn btn-ghost text-brand-700" onClick={() => onChange([...sections, { id: uid('sc'), title: '', lessons: [] }])}>
        <Plus className="size-4" aria-hidden="true" /> Ajouter une section
      </button>
    </div>
  );
};
