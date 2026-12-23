import { MessageSquare } from 'lucide-react';
import type { Student } from '@/types/skillswap';
import { Avatar } from '@/components/ui/Avatar';
import { Pager, usePager } from '@/components/ui/Pager';

const names = (skills: Student['offers']) => skills.map((s) => s.name).join(', ') || 'Rien pour le moment';

export const OtherStudents = ({ students, filter }: { students: Student[]; filter: string }) => {
  const { shown, ...pager } = usePager(students, 9, filter);
  return (
    <section className="mt-6" aria-labelledby="others-title">
      <h2 id="others-title" className="font-bold text-ink-900">Étudiants sans matching ({students.length})</h2>
      {students.length === 0 && <p className="mt-2 text-sm text-slate-600">Aucun autre étudiant ne correspond à vos filtres.</p>}
      <div className="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((s) => (
          <article key={s.id} className="card-surface flex flex-col p-5">
            <div className="flex items-center gap-3">
              <Avatar initials={s.initials} src={s.photoUrl} />
              <div className="min-w-0">
                <h3 className="font-bold text-ink-900">{s.shortName}</h3>
                <p className="truncate text-xs text-slate-600">{s.field} · {s.level}</p>
                <p className="truncate text-xs text-slate-600">{s.university}</p>
              </div>
            </div>
            <dl className="mt-3 space-y-1 text-sm text-slate-600">
              <div><dt className="inline font-semibold">Propose : </dt><dd className="inline">{names(s.offers)}</dd></div>
              <div><dt className="inline font-semibold">Recherche : </dt><dd className="inline">{names(s.wants)}</dd></div>
            </dl>
            <div className="mt-auto pt-4"><a href={`#/messages/${s.id}`} className="btn btn-outline btn-sm w-full border-base-300" aria-label={`Écrire à ${s.shortName}`}><MessageSquare className="size-4" aria-hidden="true" /> Écrire</a></div>
          </article>
        ))}
      </div>
      <Pager {...pager} label="Pages des étudiants sans matching" />
    </section>
  );
};
