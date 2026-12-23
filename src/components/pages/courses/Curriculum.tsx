import { CheckCircle2, Lock, Paperclip, PlayCircle } from 'lucide-react';
import type { Course, Lesson } from '@/types/courses';
import { durationLabel, cx } from '@/lib/format';

interface CurriculumProps {
  course: Course;
  completed?: string[];
  activeId?: string;
  locked?: (lesson: Lesson) => boolean;
  onSelect?: (lessonId: string) => void;
}

export const Curriculum = ({ course, completed = [], activeId, locked, onSelect }: CurriculumProps) => (
  <div className="divide-y divide-base-300 overflow-hidden rounded-xl border border-base-300 bg-base-100">
    {course.sections.map((s, i) => (
      <details key={s.id} open={!onSelect || s.lessons.some((l) => l.id === activeId) || i === 0} className="group">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-base-200/60 px-4 py-3">
          <span className="font-semibold text-ink-900">Section {i + 1} : {s.title}</span>
          <span className="shrink-0 text-xs text-slate-600">
            {s.lessons.filter((l) => completed.includes(l.id)).length}/{s.lessons.length} · {durationLabel(s.lessons.reduce((t, l) => t + l.seconds, 0))}
          </span>
        </summary>
        <ul>
          {s.lessons.map((l) => {
            const done = completed.includes(l.id);
            const closed = locked?.(l) ?? false;
            const Icon = closed ? Lock : done ? CheckCircle2 : PlayCircle;
            const row = (
              <>
                <Icon className={cx('size-4 shrink-0', done && !closed ? 'text-success' : 'text-slate-500')} aria-hidden="true" />
                <span className="min-w-0 flex-1 text-sm">{l.title}</span>
                {l.files.length > 0 && <span className="flex shrink-0 items-center gap-0.5 text-xs text-slate-600"><Paperclip className="size-3.5" aria-hidden="true" />{l.files.length}<span className="sr-only"> ressource(s)</span></span>}
                {l.preview && !onSelect && <span className="badge badge-sm border-0 bg-brand-50 text-brand-700">Aperçu</span>}
                <span className="shrink-0 text-xs text-slate-600">{durationLabel(l.seconds)}</span>
              </>
            );
            return (
              <li key={l.id}>
                {onSelect ? (
                  <button type="button" disabled={closed} title={closed ? 'Achetez la formation pour voir cette vidéo.' : undefined} onClick={() => onSelect(l.id)} aria-current={l.id === activeId ? 'true' : undefined} className={cx('flex w-full items-center gap-3 px-4 py-3 text-left transition enabled:hover:bg-base-200 disabled:cursor-not-allowed disabled:opacity-60', l.id === activeId && 'bg-brand-50 font-semibold text-brand-800')}>
                    {row}
                  </button>
                ) : (
                  <div className="flex items-center gap-3 px-4 py-3 text-slate-700">{row}</div>
                )}
              </li>
            );
          })}
        </ul>
      </details>
    ))}
  </div>
);
