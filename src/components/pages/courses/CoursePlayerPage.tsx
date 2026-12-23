import { useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, Download, PartyPopper } from 'lucide-react';
import type { Lesson } from '@/types/courses';
import type { Navigate } from '@/hooks/useHashRoute';
import { lessonsOf, nextLesson, progressPercent, resumeLesson } from '@/domain/courses';
import { useAppData } from '@/context/AppData';
import { ownsCourse, rewardView } from '@/domain/rewards';
import { ME } from '@/lib/me';
import { Tabs } from '@/components/ui/Tabs';
import { Avatar } from '@/components/ui/Avatar';
import { decimalFr, durationLabel, todayIso } from '@/lib/format';
import { Curriculum } from './Curriculum';
import { LessonComments } from './LessonComments';
import { LessonVotes } from './LessonVotes';

// Sauvegarder la position à chaque timeupdate (4 fois par seconde) surchargerait l'état pour rien.
const SAVE_EVERY_SECONDS = 5;

export const CoursePlayerPage = ({ courseId, navigate }: { courseId: string; navigate: Navigate }) => {
  const { courses, progress, ledger, dispatch } = useAppData();
  const course = courses.find((c) => c.id === courseId);
  const p = progress[courseId];
  const [activeId, setActiveId] = useState(() => (course ? resumeLesson(course, p)?.id : undefined));
  const [autoPlay, setAutoPlay] = useState(false);
  const [tab, setTab] = useState<'overview' | 'files' | 'comments' | 'author'>('overview');
  const lastSaved = useRef(0);
  const watched = useRef({ lessonId: '', seconds: 0, last: 0 });
  if (!course) return <p className="card-surface p-6 text-center text-slate-500">Cette formation n'existe pas ou a été retirée.</p>;

  const all = lessonsOf(course);
  const owned = ownsCourse(ledger, course, ME);
  const locked = (l: Lesson | undefined) => !owned && !l?.preview;
  const lesson = all.find((l) => l.id === activeId && !locked(l)) ?? all.find((l) => !locked(l));
  const buy = <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('courses', course.id)}>Voir le prix et acheter</button>;
  if (!lesson) return <div className="card-surface grid justify-items-center gap-3 p-6 text-center text-slate-600">Achetez cette formation pour voir ses vidéos.{buy}</div>;
  const index = all.indexOf(lesson);
  const percent = progressPercent(course, p);
  const finished = percent === 100;
  const select = (id: string, play = true) => {
    setActiveId(id);
    setAutoPlay(play);
  };
  const complete = () => {
    void dispatch({ type: 'lesson/complete', courseId, lessonId: lesson.id });
    const next = nextLesson(course, lesson.id);
    if (next && !locked(next)) select(next.id);
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('courses', course.id)}><ArrowLeft className="size-4" aria-hidden="true" /> {course.title}</button>
        <div className="flex min-w-48 items-center gap-3 text-sm">
          <progress className="progress progress-primary h-2 w-40" value={percent} max={100} aria-label={`Progression du cours ${percent} %`} />
          <span className="font-semibold text-ink-900">{percent} %</span>
        </div>
      </div>

      {!owned && <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50 p-3 text-sm text-brand-800">Vous regardez les aperçus gratuits de cette formation.{buy}</div>}
      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="min-w-0">
          <div className="overflow-hidden rounded-xl bg-black shadow-lift">
            <video
              key={lesson.id}
              src={lesson.src}
              controls
              autoPlay={autoPlay}
              playsInline
              className="aspect-video w-full"
              aria-label={`Vidéo : ${lesson.title}`}
              onLoadedMetadata={(e) => {
                const saved = p?.positions[lesson.id] ?? 0;
                if (saved > 0 && saved < e.currentTarget.duration - 2) e.currentTarget.currentTime = saved;
              }}
              onTimeUpdate={(e) => {
                const t = e.currentTarget.currentTime;
                const w = watched.current;
                if (w.lessonId !== lesson.id) watched.current = { lessonId: lesson.id, seconds: 0, last: t };
                // Un écart de plus d'une seconde et demie vient d'un saut dans la vidéo : il ne compte pas comme temps regardé.
                else if (t - w.last > 0 && t - w.last < 1.5) w.seconds += t - w.last;
                watched.current.last = t;
                if (Math.abs(t - lastSaved.current) < SAVE_EVERY_SECONDS) return;
                lastSaved.current = t;
                void dispatch({ type: 'lesson/position', courseId, lessonId: lesson.id, seconds: t });
              }}
              onEnded={() => {
                const played = watched.current.lessonId === lesson.id ? watched.current.seconds : 0;
                if (rewardView(ledger, lesson, course.authorId, ME, played, todayIso()).ok) {
                  void dispatch({ type: 'lesson/viewed', courseId, lessonId: lesson.id, played });
                }
                complete();
              }}
            />
          </div>
          <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-brand-700">Leçon {index + 1} sur {all.length} · {durationLabel(lesson.seconds)}</p>
              <h1 className="text-xl font-extrabold text-ink-900">{lesson.title}</h1>
            </div>
            <div className="flex gap-2">
              <button type="button" className="btn btn-outline btn-sm border-base-300" disabled={index <= 0 || locked(all[index - 1])} onClick={() => select(all[index - 1]!.id)}><ChevronLeft className="size-4" aria-hidden="true" /> Précédente</button>
              <button type="button" className="btn btn-primary btn-sm" onClick={complete}>
                {p?.completed.includes(lesson.id) ? 'Leçon suivante' : 'Marquer comme terminée'} <ChevronRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          <LessonVotes lesson={lesson} own={course.authorId === ME} />
          {finished && (
            <p className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800" role="status">
              <PartyPopper className="size-5" aria-hidden="true" /> Formation terminée : bravo !
            </p>
          )}
          <div className="mt-6">
            <Tabs ariaLabel="Informations du cours" active={tab} onChange={setTab} items={[{ id: 'overview', label: 'Aperçu' }, { id: 'files', label: 'Ressources', count: lesson.files.length }, { id: 'comments', label: 'Commentaires' }, { id: 'author', label: 'Formateur' }]} />
            <div className="mt-4" role="tabpanel">
              {tab === 'comments' && <LessonComments key={lesson.id} lessonId={lesson.id} />}
              {tab === 'files' && (lesson.files.length === 0 ? <p className="text-sm text-slate-600">Aucune ressource jointe à cette vidéo.</p> : (
                <ul className="space-y-2">
                  {lesson.files.map((f) => (
                    <li key={f.id}><a href={`/api/files/${f.id}`} download={f.name} className="flex items-center gap-3 rounded-lg border border-base-300 p-3 text-sm hover:bg-base-200">
                      <Download className="size-4 shrink-0 text-brand-700" aria-hidden="true" /><span className="min-w-0 flex-1 truncate font-medium text-ink-900">{f.name}</span><span className="shrink-0 text-xs text-slate-600">{decimalFr(Math.max(0.1, f.size / 1_048_576))} Mo</span>
                    </a></li>
                  ))}
                </ul>
              ))}
              {tab === 'overview' && (
                <>
                  <p className="leading-relaxed text-slate-600">{course.description}</p>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {course.objectives.map((o) => <li key={o} className="flex gap-2 text-sm text-slate-600"><CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden="true" />{o}</li>)}
                  </ul>
                </>
              )}
              {tab === 'author' && (
                <p className="flex items-center gap-3 text-sm text-slate-600"><Avatar initials={course.authorInitials} size="sm" /> {course.authorName}, auteur de {courses.filter((c) => c.authorId === course.authorId).length} formation(s).</p>
              )}
            </div>
          </div>
        </div>
        <aside aria-label="Programme du cours" className="xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:overflow-y-auto">
          <h2 className="mb-3 font-bold text-ink-900">Programme</h2>
          <Curriculum course={course} completed={p?.completed} activeId={lesson.id} locked={locked} onSelect={(id) => select(id)} />
        </aside>
      </div>
    </>
  );
};
