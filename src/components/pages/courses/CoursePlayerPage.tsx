import { useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, PartyPopper } from 'lucide-react';
import type { Navigate } from '@/hooks/useHashRoute';
import { lessonsOf, nextLesson, progressPercent, resumeLesson } from '@/domain/courses';
import { useAppData } from '@/context/AppData';
import { useToast } from '@/components/ui/Toast';
import { rewardView, viewReward } from '@/domain/rewards';
import { TODAY } from '@/context/rewardsReducer';
import { ME } from '@/data/mockData';
import { Tabs } from '@/components/ui/Tabs';
import { Avatar } from '@/components/ui/Avatar';
import { durationLabel } from '@/lib/format';
import { Curriculum } from './Curriculum';

// Sauvegarder la position à chaque timeupdate (4 fois par seconde) surchargerait l'état pour rien.
const SAVE_EVERY_SECONDS = 5;

export const CoursePlayerPage = ({ courseId, navigate }: { courseId: string; navigate: Navigate }) => {
  const { courses, progress, ledger, dispatch } = useAppData();
  const { notify } = useToast();
  const course = courses.find((c) => c.id === courseId);
  const p = progress[courseId];
  const [activeId, setActiveId] = useState(() => (course ? resumeLesson(course, p)?.id : undefined));
  const [autoPlay, setAutoPlay] = useState(false);
  const [tab, setTab] = useState<'overview' | 'author'>('overview');
  const lastSaved = useRef(0);
  const watched = useRef({ lessonId: '', seconds: 0, last: 0 });
  if (!course) return <p className="card-surface p-6 text-center text-slate-500">Cette formation n'existe pas ou a été retirée.</p>;

  const all = lessonsOf(course);
  const index = all.findIndex((l) => l.id === activeId);
  const lesson = all[index] ?? all[0]!;
  const percent = progressPercent(course, p);
  const finished = percent === 100;
  const select = (id: string, play = true) => {
    setActiveId(id);
    setAutoPlay(play);
  };
  const complete = () => {
    dispatch({ type: 'lesson/complete', courseId, lessonId: lesson.id });
    const next = nextLesson(course, lesson.id);
    if (next) select(next.id);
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
                dispatch({ type: 'lesson/position', courseId, lessonId: lesson.id, seconds: t });
              }}
              onEnded={() => {
                const played = watched.current.lessonId === lesson.id ? watched.current.seconds : 0;
                if (rewardView(ledger, lesson, course.authorId, ME, played, TODAY).ok) notify(`Vue complète : ${viewReward(lesson.seconds)} SkillCoins versés à ${course.authorName}.`, 'info');
                dispatch({ type: 'lesson/viewed', courseId, lessonId: lesson.id, played });
                complete();
              }}
            />
          </div>
          <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Leçon {index + 1} sur {all.length} · {durationLabel(lesson.seconds)}</p>
              <h1 className="text-xl font-extrabold text-ink-900">{lesson.title}</h1>
            </div>
            <div className="flex gap-2">
              <button type="button" className="btn btn-outline btn-sm border-base-300" disabled={index <= 0} onClick={() => select(all[index - 1]!.id)}><ChevronLeft className="size-4" aria-hidden="true" /> Précédente</button>
              <button type="button" className="btn btn-primary btn-sm" onClick={complete}>
                {p?.completed.includes(lesson.id) ? 'Leçon suivante' : 'Marquer comme terminée'} <ChevronRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          {finished && (
            <p className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800" role="status">
              <PartyPopper className="size-5" aria-hidden="true" /> Formation terminée : bravo !
            </p>
          )}
          <div className="mt-6">
            <Tabs ariaLabel="Informations du cours" active={tab} onChange={setTab} items={[{ id: 'overview', label: 'Aperçu' }, { id: 'author', label: 'Formateur' }]} />
            <div className="mt-4" role="tabpanel">
              {tab === 'overview' ? (
                <>
                  <p className="leading-relaxed text-slate-600">{course.description}</p>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {course.objectives.map((o) => <li key={o} className="flex gap-2 text-sm text-slate-600"><CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden="true" />{o}</li>)}
                  </ul>
                </>
              ) : (
                <p className="flex items-center gap-3 text-sm text-slate-600"><Avatar initials={course.authorInitials} size="sm" /> {course.authorName}, auteur de {courses.filter((c) => c.authorId === course.authorId).length} formation(s).</p>
              )}
            </div>
          </div>
        </div>
        <aside aria-label="Programme du cours" className="xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:overflow-y-auto">
          <h2 className="mb-3 font-bold text-ink-900">Programme</h2>
          <Curriculum course={course} completed={p?.completed} activeId={lesson.id} onSelect={(id) => select(id)} />
        </aside>
      </div>
    </>
  );
};
