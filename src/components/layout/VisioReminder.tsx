import { useState } from 'react';
import { Video } from 'lucide-react';
import { useAppData } from '@/context/AppData';
import { visioPhase } from '@/domain/visio';
import type { Navigate } from '@/hooks/useHashRoute';
import { useNow } from '@/hooks/useNow';

const key = (id: string) => `visio-vue-${id}`;

/** Reste affiché pendant tout le créneau, jusqu'à ce que l'étudiant clique. */
export const VisioReminder = ({ navigate }: { navigate: Navigate }) => {
  const { sessions } = useAppData();
  const now = useNow(1000);
  const [, setSeen] = useState('');
  const due = sessions.filter((s) => visioPhase(s, now) === 'open' && !sessionStorage.getItem(key(s.id)));

  const open = (id: string) => {
    sessionStorage.setItem(key(id), '1');
    setSeen(id);
    navigate('visio', id);
  };

  return (
    <div role="alert" className="fixed right-4 top-20 z-[900] grid w-80 max-w-[calc(100vw-2rem)] gap-3">
      {due.map((s) => (
        <button key={s.id} type="button" onClick={() => open(s.id)} className="flex items-start gap-3 rounded-xl border border-brand-200 bg-base-100 p-4 text-left shadow-lift transition hover:border-brand-700">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-700 text-white"><Video className="size-5" aria-hidden="true" /></span>
          <span className="min-w-0 text-sm">
            <span className="block font-bold text-ink-900">C’est l’heure de votre visio</span>
            <span className="block text-slate-600">{s.subject} avec {s.partnerName}, jusqu’à {s.endTime}</span>
            <span className="mt-1 block font-semibold text-brand-700">Cliquez pour rejoindre</span>
          </span>
        </button>
      ))}
    </div>
  );
};
