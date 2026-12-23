import { Clock3, PlayCircle, Star, Users } from 'lucide-react';
import type { Course } from '@/types/courses';
import { courseSeconds, lessonsOf, MAX_STARS, progressPercent, starsOf } from '@/domain/courses';
import { useAppData } from '@/context/AppData';
import { LevelBadge } from '@/components/ui/LevelBadge';
import { decimalFr, durationLabel, integerFr } from '@/lib/format';
import { BuyCourse } from './BuyCourse';
import { CourseCover } from './CourseCover';

export const CourseCard = ({ course, onOpen }: { course: Course; onOpen: () => void }) => {
  const { progress } = useAppData();
  const percent = progressPercent(course, progress[course.id]);
  const stars = starsOf(lessonsOf(course));
  const started = Boolean(progress[course.id]);
  return (
    <article className="card-surface group flex flex-col overflow-hidden transition">
      <button type="button" onClick={onOpen} className="text-left" aria-label={`Ouvrir la formation ${course.title}`}>
        <CourseCover course={course} className="transition group-hover:brightness-110" />
      </button>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 font-bold text-ink-900">
          <button type="button" onClick={onOpen} className="text-left hover:text-brand-700">{course.title}</button>
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">par {course.authorName}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1 font-semibold text-amber-700"><Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />{stars === null ? 'Nouveau' : `${decimalFr(stars)}/${MAX_STARS}`}</span>
          <span className="inline-flex items-center gap-1"><Users className="size-3.5" aria-hidden="true" />{integerFr(course.learners)}</span>
          <span className="inline-flex items-center gap-1"><PlayCircle className="size-3.5" aria-hidden="true" />{lessonsOf(course).length} leçons</span>
          <span className="inline-flex items-center gap-1"><Clock3 className="size-3.5" aria-hidden="true" />{durationLabel(courseSeconds(course))}</span>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <LevelBadge level={course.level} />
          {started && <span className="text-xs font-semibold text-brand-700">{percent} % terminé</span>}
        </div>
        {started && <progress className="progress progress-primary mt-2 h-1.5 w-full" value={percent} max={100} aria-label={`Progression ${percent} %`} />}
        <BuyCourse course={course} />
      </div>
    </article>
  );
};
