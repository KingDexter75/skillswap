import { useState } from 'react';
import type { CourseSection } from '@/types/courses';
import type { SkillLevel } from '@/types/skillswap';
import type { Navigate } from '@/hooks/useHashRoute';
import { courseSeconds, lessonsOf, validateCourse, validateCourseInfo } from '@/domain/courses';
import { ME } from '@/lib/me';
import { uid, useAppData } from '@/context/AppData';
import { PageHeader } from '@/components/ui/PageHeader';
import { useToast } from '@/components/ui/Toast';
import { cx, durationLabel, todayIso } from '@/lib/format';
import { CurriculumEditor } from './CurriculumEditor';
import { Curriculum } from './Curriculum';
import { CourseCover } from './CourseCover';

const STEPS = ['Informations', 'Programme', 'Aperçu'] as const;
const label = 'mb-1.5 block text-sm font-semibold';

export const CourseNewPage = ({ navigate }: { navigate: Navigate }) => {
  const { dispatch, profile, topics } = useAppData();
  const { notify } = useToast();
  const [id] = useState(() => uid('cr'));
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [info, setInfo] = useState({ title: '', subtitle: '', description: '', objectives: '', topic: topics[0]!.id, level: 'Débutant' as SkillLevel });
  const [sections, setSections] = useState<CourseSection[]>([{ id: uid('sc'), title: 'Introduction', lessons: [] }]);
  const set = <K extends keyof typeof info>(k: K, v: (typeof info)[K]) => setInfo((d) => ({ ...d, [k]: v }));

  const draft = {
    id, ...info, objectives: info.objectives.split('\n').map((o) => o.trim()).filter(Boolean),
    authorId: ME, authorName: profile.shortName, authorInitials: profile.initials, rating: 0, learners: 0, createdAt: todayIso(), sections,
  };

  const next = () => {
    const problem = step === 0 ? validateCourseInfo(draft) : validateCourse(draft);
    setError(problem ?? '');
    if (!problem) setStep(step + 1);
  };

  const publish = async () => {
    const problem = validateCourse(draft);
    if (problem) return setError(problem);
    if (!(await dispatch({ type: 'course/publish', course: draft }))) return;
    notify('Formation publiée : elle est visible dans le catalogue.');
    navigate('courses', draft.id);
  };

  return (
    <>
      <PageHeader title="Publier une formation" subtitle="Découpez votre cours en vidéos de 10 minutes maximum, regroupées en sections." />
      <ul className="steps mb-6 w-full">
        {STEPS.map((s, i) => <li key={s} className={cx('step', i <= step && 'step-primary')}>{s}</li>)}
      </ul>

      {step === 0 && (
        <div className="card-surface grid gap-4 p-5 sm:grid-cols-2">
          <label className="sm:col-span-2"><span className={label}>Titre</span><input className="input w-full" maxLength={80} value={info.title} onChange={(e) => set('title', e.target.value)} placeholder="Ex. Python pour débutants" /></label>
          <label className="sm:col-span-2"><span className={label}>Sous-titre</span><input className="input w-full" maxLength={120} value={info.subtitle} onChange={(e) => set('subtitle', e.target.value)} /></label>
          <label><span className={label}>Domaine</span><select className="select w-full" value={info.topic} onChange={(e) => set('topic', e.target.value)}>{topics.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
          <label><span className={label}>Niveau</span><select className="select w-full" value={info.level} onChange={(e) => set('level', e.target.value as SkillLevel)}><option>Débutant</option><option>Intermédiaire</option><option>Avancé</option></select></label>
          <label className="sm:col-span-2"><span className={label}>Description</span><textarea className="textarea h-28 w-full" maxLength={1000} value={info.description} onChange={(e) => set('description', e.target.value)} /></label>
          <label className="sm:col-span-2"><span className={label}>Objectifs (un par ligne)</span><textarea className="textarea h-24 w-full" maxLength={600} value={info.objectives} onChange={(e) => set('objectives', e.target.value)} /></label>
        </div>
      )}
      {step === 1 && <CurriculumEditor sections={sections} onChange={setSections} />}
      {step === 2 && (
        <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
          <div className="card-surface h-fit overflow-hidden">
            <CourseCover course={draft} />
            <div className="p-4 text-sm text-slate-600">{lessonsOf(draft).length} vidéos · {durationLabel(courseSeconds(draft))}</div>
          </div>
          <Curriculum course={draft} />
        </div>
      )}

      {error && <p className="mt-4 text-sm font-medium text-error" role="alert">{error}</p>}
      <div className="mt-6 flex justify-between gap-2">
        <button type="button" className="btn btn-ghost" onClick={() => (step ? setStep(step - 1) : navigate('courses'))}>{step ? 'Retour' : 'Annuler'}</button>
        {step < 2 ? <button type="button" className="btn btn-primary" onClick={next}>Continuer</button> : <button type="button" className="btn btn-primary" onClick={() => void publish()}>Publier la formation</button>}
      </div>
    </>
  );
};
