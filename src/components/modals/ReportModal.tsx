import { useState, type FormEvent } from 'react';
import { uid, useAppData } from '@/context/AppData';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

const REASONS = ['Comportement abusif ou irrespectueux', 'Absence non justifiée à une séance', 'Compétence mensongère', 'Contenu inapproprié', 'Tentative de fraude aux SkillCoins'] as const;

export const ReportModal = ({ target, onClose }: { target: string; onClose: () => void }) => {
  const { dispatch, profile } = useAppData();
  const { notify } = useToast();
  const [reason, setReason] = useState<string>(REASONS[0]);
  const [details, setDetails] = useState('');

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const severity = reason.includes('fraude') || reason.includes('abusif') ? 'Élevée' : 'Moyenne';
    void dispatch({ type: 'report/add', report: { id: uid('rp'), reason: details.trim() ? `${reason} : ${details.trim()}` : reason, target, reporter: profile.shortName, minutesAgo: 0, severity } })
      .then((ok) => { if (ok) notify('Signalement envoyé : un administrateur va l’examiner.'); });
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Signaler un comportement"
      description={`Cible : ${target}. Votre identité n'est pas communiquée à la personne signalée.`}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Annuler</button>
          <button type="submit" form="report-form" className="btn btn-error">Envoyer le signalement</button>
        </>
      }
    >
      <form id="report-form" className="space-y-4" onSubmit={submit}>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Motif</span>
          <select className="select w-full" value={reason} onChange={(e) => setReason(e.target.value)}>
            {REASONS.map((r) => <option key={r}>{r}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Précisions (facultatif)</span>
          <textarea className="textarea h-24 w-full" maxLength={500} value={details} onChange={(e) => setDetails(e.target.value)} />
        </label>
      </form>
    </Modal>
  );
};
