import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

export const HelpModal = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const { notify } = useToast();
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Centre d'aide"
      description="Décrivez votre problème, nous revenons vers vous rapidement."
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Annuler</button>
          <button type="submit" form="help-form" className="btn btn-primary">Envoyer</button>
        </>
      }
    >
      <form
        id="help-form"
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          onClose();
          notify('Votre demande a bien été envoyée au support.');
        }}
      >
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Sujet</span>
          <select className="select w-full" defaultValue="Crédits-temps">
            <option>Crédits-temps</option>
            <option>Sessions</option>
            <option>Compte et profil</option>
            <option>Signaler un problème</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Message</span>
          <textarea className="textarea h-28 w-full" required placeholder="Expliquez-nous ce qui se passe…" />
        </label>
      </form>
    </Modal>
  );
};
