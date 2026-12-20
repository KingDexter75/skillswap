import { useState } from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { useToast } from '@/components/ui/Toast';

export const AdminSettingsPage = () => {
  const { notify } = useToast();
  const [welcomeCredits, setWelcomeCredits] = useState(3);
  const [requireUnivEmail, setRequireUnivEmail] = useState(true);
  const [autoModeration, setAutoModeration] = useState(true);
  return (
    <>
      <PageHeader title="Paramètres" subtitle="Configuration générale de la plateforme." />
      <form
        className="card-surface max-w-2xl divide-y divide-base-300"
        onSubmit={(e) => { e.preventDefault(); notify('Paramètres enregistrés.'); }}
      >
        <label className="flex items-center justify-between gap-4 p-5">
          <span>
            <span className="block font-semibold text-ink-900">Crédits de bienvenue</span>
            <span className="block text-sm text-slate-500">Offerts à chaque nouvel inscrit.</span>
          </span>
          <input type="number" min={0} max={10} className="input input-sm w-20" value={welcomeCredits} onChange={(e) => setWelcomeCredits(Number(e.target.value))} />
        </label>
        <label className="flex cursor-pointer items-center justify-between gap-4 p-5">
          <span>
            <span className="block font-semibold text-ink-900">Email universitaire obligatoire</span>
            <span className="block text-sm text-slate-500">Restreindre l'inscription aux domaines universitaires.</span>
          </span>
          <input type="checkbox" className="toggle toggle-primary" checked={requireUnivEmail} onChange={(e) => setRequireUnivEmail(e.target.checked)} />
        </label>
        <label className="flex cursor-pointer items-center justify-between gap-4 p-5">
          <span>
            <span className="block font-semibold text-ink-900">Modération automatique</span>
            <span className="block text-sm text-slate-500">Masquer une ressource après 3 signalements.</span>
          </span>
          <input type="checkbox" className="toggle toggle-primary" checked={autoModeration} onChange={(e) => setAutoModeration(e.target.checked)} />
        </label>
        <div className="flex justify-end p-5">
          <button type="submit" className="btn btn-primary">Enregistrer</button>
        </div>
      </form>
    </>
  );
};
