import { useState } from 'react';
import { ArrowLeft, Check, Clock3, Pencil, PlayCircle, Star, Trash2, Users } from 'lucide-react';
import type { Navigate } from '@/hooks/useHashRoute';
import { ME } from '@/lib/me';
import { courseSeconds, lessonsOf, MAX_STARS, progressPercent, starsOf } from '@/domain/courses';
import { ownsCourse } from '@/domain/rewards';
import { useAppData } from '@/context/AppData';
import { DeleteCourseModal } from '@/components/modals/DeleteCourseModal';
import { Avatar } from '@/components/ui/Avatar';
import { LevelBadge } from '@/components/ui/LevelBadge';
import { decimalFr, durationLabel, integerFr, shortDate } from '@/lib/format';
import { BuyCourse } from './BuyCourse';
import { CourseCover } from './CourseCover';
import { Curriculum } from './Curriculum';

export const CourseDetailPage = ({ courseId, navigate }: { courseId: string; navigate: Navigate }) => {
  const { courses, progress, ledger } = useAppData();
  const [deleting, setDeleting] = useState(false);
  const course = courses.find((c) => c.id === courseId);
  if (!course) return <p className="card-surface p-6 text-center text-slate-500">Cette formation n'existe pas ou a été retirée.</p>;
  const p = progress[course.id];
  const percent = progressPercent(course, p);
  const stars = starsOf(lessonsOf(course));
  const owned = ownsCourse(ledger, course, ME);
  const learn = () => navigate('courses', `${course.id}/learn`);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('courses')}><ArrowLeft className="size-4" aria-hidden="true" /> Toutes les formations</button>
        {course.authorId === ME && (
          <div className="flex gap-2">
            <button type="button" className="btn btn-outline btn-sm border-base-300" onClick={() => navigate('courses', `${course.id}/edit`)}><Pencil className="size-4" aria-hidden="true" /> Modifier</button>
            <button type="button" className="btn btn-ghost btn-sm text-error" onClick={() => setDeleting(true)}><Trash2 className="size-4" aria-hidden="true" /> Supprimer</button>
          </div>
        )}
      </div>
      {deleting && <DeleteCourseModal course={course} onClose={() => setDeleting(false)} onDeleted={() => navigate('my-courses')} />}
      <section className="bg-ink-950 overflow-hidden rounded-xl text-white">
        <div className="grid gap-6 p-6 sm:p-8 xl:grid-cols-[1fr_20rem] xl:items-center">
          <div>
            <LevelBadge level={course.level} />
            <h1 className="mt-3 text-2xl font-extrabold leading-tight sm:text-3xl">{course.title}</h1>
            <p className="mt-2 text-slate-300">{course.subtitle}</p>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-300">
              <span className="inline-flex items-center gap-1 font-semibold text-amber-300"><Star className="size-4 fill-amber-400 text-amber-400" aria-hidden="true" />{stars === null ? 'Aucun vote' : `${decimalFr(stars)} étoiles sur ${MAX_STARS}`}</span>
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
              {owned ? <button type="button" className="btn btn-primary mt-3 w-full" onClick={learn}>{p ? 'Reprendre la formation' : 'Commencer la formation'}</button> : (
                <div className="grid gap-2">
                  <BuyCourse course={course} />
                  {lessonsOf(course).some((l) => l.preview) && <button type="button" className="btn btn-ghost btn-sm" onClick={learn}>Voir les aperçus gratuits</button>}
                  <p className="text-xs text-slate-500">1 SkillCoin par minute de vidéo, à payer une seule fois.</p>
                </div>
              )}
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
          <p className="text-xs font-semibold text-slate-500">Formateur</p>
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
