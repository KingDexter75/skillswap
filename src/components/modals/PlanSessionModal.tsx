import { useEffect, useState, type FormEvent } from 'react';
import type { SessionItem, SessionMode, SubjectIcon } from '@/types/skillswap';
import { Modal } from '@/components/ui/Modal';
import { uid, useAppData } from '@/context/AppData';
import { useWallet } from '@/hooks/useWallet';
import { ME } from '@/lib/me';
import { COINS_PER_HOUR, sessionCost } from '@/domain/wallet';
import { addDays, coins, todayIso } from '@/lib/format';
import { useToast } from '@/components/ui/Toast';

const SUBJECTS: { label: string; icon: SubjectIcon }[] = [
  { label: 'Développement Web', icon: 'code' },
  { label: 'Algorithmique', icon: 'code' },
  { label: 'Mathématiques appliquées', icon: 'math' },
  { label: 'Bases de données SQL', icon: 'database' },
  { label: 'Anglais technique', icon: 'language' },
  { label: 'Design UI / UX', icon: 'design' },
  { label: 'Réseaux informatiques', icon: 'network' },
  { label: 'Physique — Mécanique', icon: 'physics' },
  { label: 'Comptabilité générale', icon: 'finance' },
];

const toMinutes = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};

export const PlanSessionModal = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const { dispatch, peers } = useAppData();
  const wallet = useWallet();
  const { notify } = useToast();
  const [subjectLabel, setSubjectLabel] = useState(SUBJECTS[0]!.label);
  const [partnerId, setPartnerId] = useState('');
  const [role, setRole] = useState<'tutor' | 'learner'>('tutor');
  const [topic, setTopic] = useState('');
  const [date, setDate] = useState(() => addDays(todayIso(), 7));
  const [start, setStart] = useState('14:00');
  const [end, setEnd] = useState('15:00');
  const [mode, setMode] = useState<SessionMode>('Distanciel');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (open) setError('');
  }, [open]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const duration = (toMinutes(end) - toMinutes(start)) / 60;
    if (duration <= 0) {
      setError("L'heure de fin doit être postérieure à l'heure de début.");
      return;
    }
    const subj = SUBJECTS.find((s) => s.label === subjectLabel) ?? SUBJECTS[0]!;
    const hours = Math.round(duration * 2) / 2;
    if (role === 'learner' && wallet.available < sessionCost(hours)) {
      setError(`Solde insuffisant : ${coins(sessionCost(hours))} nécessaires.`);
      return;
    }
    const p = peers.find((x) => x.id === partnerId) ?? peers[0];
    if (!p) return setError('Aucun autre étudiant n’est encore inscrit.');
    const session: SessionItem = {
      id: uid('se'),
      partnerId: p.id,
      tutorId: role === 'tutor' ? ME : p.id,
      learnerId: role === 'tutor' ? p.id : ME,
      validatedBy: { tutor: false, learner: false },
      requestedBy: ME,
      subject: subj.label,
      topic: topic.trim() || 'Séance de révision',
      icon: subj.icon,
      partnerName: p.shortName,
      partnerInitials: p.initials,
      date,
      startTime: start,
      endTime: end,
      mode,
      location: mode === 'Distanciel' ? 'Lien de visio partagé dans la messagerie' : 'Présentiel (Bibliothèque)',
      hours,
      status: 'pending',
    };
    setSending(true);
    const added = await dispatch({ type: 'session/add', session });
    setSending(false);
    if (!added) return;
    notify(`Demande envoyée à ${p.shortName} : elle apparaît en attente.`);
    setTopic('');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Planifier une séance"
      description={`1 heure de tutorat = ${COINS_PER_HOUR} SkillCoins, transférés après validation.`}
      size="lg"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Annuler</button>
          <button type="submit" form="plan-session-form" className="btn btn-primary" disabled={sending}>Planifier</button>
        </>
      }
    >
      <form id="plan-session-form" className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => void submit(e)}>
        <label className="form-control sm:col-span-1">
          <span className="mb-1.5 block text-sm font-semibold">Matière</span>
          <select className="select w-full" value={subjectLabel} onChange={(e) => setSubjectLabel(e.target.value)}>
            {SUBJECTS.map((s) => <option key={s.label}>{s.label}</option>)}
          </select>
        </label>
        <label className="form-control">
          <span className="mb-1.5 block text-sm font-semibold">Partenaire</span>
          <select className="select w-full" value={partnerId} onChange={(e) => setPartnerId(e.target.value)}>
            {peers.map((p) => <option key={p.id} value={p.id}>{p.shortName}</option>)}
          </select>
        </label>
        <label className="form-control sm:col-span-2">
          <span className="mb-1.5 block text-sm font-semibold">Thème de la séance</span>
          <input className="input w-full" placeholder="Ex. Jointures SQL et sous-requêtes" value={topic} onChange={(e) => setTopic(e.target.value)} />
        </label>
        <fieldset className="sm:col-span-2">
          <legend className="mb-1.5 text-sm font-semibold">Votre rôle</legend>
          <div className="join w-full">
            <button type="button" className={`btn join-item flex-1 ${role === 'tutor' ? 'btn-primary' : 'btn-outline border-base-300'}`} onClick={() => setRole('tutor')} aria-pressed={role === 'tutor'}>Je donne le cours</button>
            <button type="button" className={`btn join-item flex-1 ${role === 'learner' ? 'btn-primary' : 'btn-outline border-base-300'}`} onClick={() => setRole('learner')} aria-pressed={role === 'learner'}>Je reçois le cours</button>
          </div>
        </fieldset>
        <label className="form-control">
          <span className="mb-1.5 block text-sm font-semibold">Date</span>
          <input type="date" className="input w-full" value={date} min={todayIso()} onChange={(e) => setDate(e.target.value)} required />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="form-control">
            <span className="mb-1.5 block text-sm font-semibold">Début</span>
            <input type="time" className="input w-full" value={start} onChange={(e) => setStart(e.target.value)} required />
          </label>
          <label className="form-control">
            <span className="mb-1.5 block text-sm font-semibold">Fin</span>
            <input type="time" className="input w-full" value={end} onChange={(e) => setEnd(e.target.value)} required />
          </label>
        </div>
        <fieldset className="sm:col-span-2">
          <legend className="mb-1.5 text-sm font-semibold">Mode</legend>
          <div className="flex gap-4">
            {(['Distanciel', 'Présentiel'] as const).map((m) => (
              <label key={m} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                <input type="radio" name="mode" className="radio radio-primary radio-sm" checked={mode === m} onChange={() => setMode(m)} />
                {m === 'Présentiel' ? 'Présentiel (Bibliothèque)' : m}
              </label>
            ))}
          </div>
        </fieldset>
        {error && <p className="text-sm font-medium text-error sm:col-span-2" role="alert">{error}</p>}
      </form>
    </Modal>
  );
};
