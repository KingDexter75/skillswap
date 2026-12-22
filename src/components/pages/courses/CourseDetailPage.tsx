import { ArrowLeft, Check, Clock3, PlayCircle, Star, Users } from 'lucide-react';
import type { Navigate } from '@/hooks/useHashRoute';
import { courseSeconds, lessonsOf, progressPercent } from '@/domain/courses';
import { useAppData } from '@/context/AppData';
import { Avatar } from '@/components/ui/Avatar';
import { LevelBadge } from '@/components/ui/LevelBadge';
import { decimalFr, durationLabel, integerFr, shortDate } from '@/lib/format';
import { CourseCover } from './CourseCover';
import { Curriculum } from './Curriculum';

export const CourseDetailPage = ({ courseId, navigate }: { courseId: string; navigate: Navigate }) => {
  const { courses, progress } = useAppData();
  const course = courses.find((c) => c.id === courseId);
  if (!course) return <p className="card-surface p-6 text-center text-slate-500">Cette formation n'existe pas ou a été retirée.</p>;
  const p = progress[course.id];
  const percent = progressPercent(course, p);
  const learn = () => navigate('courses', `${course.id}/learn`);

  return (
    <>
      <button type="button" className="btn btn-ghost btn-sm mb-4" onClick={() => navigate('courses')}><ArrowLeft className="size-4" aria-hidden="true" /> Toutes les formations</button>
      <section className="sidebar-gradient overflow-hidden rounded-2xl text-white">
        <div className="grid gap-6 p-6 sm:p-8 xl:grid-cols-[1fr_20rem] xl:items-center">
          <div>
            <LevelBadge level={course.level} />
            <h1 className="mt-3 text-2xl font-extrabold leading-tight sm:text-3xl">{course.title}</h1>
            <p className="mt-2 text-slate-300">{course.subtitle}</p>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-300">
              <span className="inline-flex items-center gap-1 font-semibold text-amber-300"><Star className="size-4 fill-amber-400 text-amber-400" aria-hidden="true" />{decimalFr(course.rating)}</span>
              <span className="inline-flex items-center gap-1"><Users className="size-4" aria-hidden="true" />{integerFr(course.learners)} étudiants</span>
              <span className="inline-flex items-center gap-1"><PlayCircle className="size-4" aria-hidden="true" />{lessonsOf(course).length} leçons</span>
              <span className="inline-flex items-center gap-1"><Clock3 className="size-4" aria-hidden="true" />{durationLabel(courseSeconds(course))}</span>
            </div>
            <p className="mt-3 flex items-center gap-2 text-sm text-slate-300"><Avatar initials={course.authorInitials} size="xs" /> Créée par {course.authorName} · {shortDate(course.createdAt)}</p>
          </div>
          <div className="overflow-hidden rounded-xl bg-base-100 text-ink-900 shadow-lift xl:max-w-none sm:max-w-sm">
            <CourseCover course={course} />
            <div className="p-4">
              {p && <><p className="text-sm font-semibold">{percent} % terminé</p><progress className="progress progress-primary mt-1 h-1.5 w-full" value={percent} max={100} aria-label={`Progression ${percent} %`} /></>}
              <button type="button" className="btn btn-primary mt-3 w-full" onClick={learn}>{p ? 'Reprendre la formation' : 'Commencer la formation'}</button>
              <p className="mt-2 text-center text-xs text-slate-500">Accès gratuit · l’auteur reçoit 1 SkillCoin par minute à chaque premier visionnage complet</p>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-8 grid gap-8 xl:grid-cols-[1fr_20rem]">
        <div className="space-y-8">
          <section className="card-surface p-5" aria-labelledby="objectives">
            <h2 id="objectives" className="text-lg font-bold text-ink-900">Ce que vous allez apprendre</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {course.objectives.map((o) => <li key={o} className="flex gap-2 text-sm text-slate-600"><Check className="size-4 shrink-0 text-success" aria-hidden="true" />{o}</li>)}
            </ul>
          </section>
          <section aria-labelledby="program">
            <h2 id="program" className="mb-3 text-lg font-bold text-ink-900">Programme du cours</h2>
            <Curriculum course={course} completed={p?.completed} />
          </section>
          <section aria-labelledby="description">
            <h2 id="description" className="text-lg font-bold text-ink-900">Description</h2>
            <p className="mt-2 leading-relaxed text-slate-600">{course.description}</p>
          </section>
        </div>
        <aside className="card-surface h-fit p-5" aria-label="Formateur">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Formateur</p>
          <div className="mt-3 flex items-center gap-3">
            <Avatar initials={course.authorInitials} />
            <div>
              <p className="font-bold text-ink-900">{course.authorName}</p>
              <p className="text-xs text-slate-500">{courses.filter((c) => c.authorId === course.authorId).length} formation(s) publiée(s)</p>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
};
