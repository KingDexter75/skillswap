import type { ResourceItem } from '@/types/skillswap';
import { useAppData } from '@/context/AppData';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

export const WithdrawModal = ({ resource, onClose }: { resource: ResourceItem; onClose: () => void }) => {
  const { dispatch } = useAppData();
  const { notify } = useToast();
  const withdraw = async () => {
    onClose();
    if (await dispatch({ type: 'resource/withdraw', id: resource.id })) notify(`« ${resource.title} » retirée de la plateforme.`);
  };
  return (
    <Modal
      open
      onClose={onClose}
      title={`Retirer « ${resource.title} » ?`}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Annuler</button>
          <button type="button" className="btn btn-error" onClick={() => void withdraw()}>Retirer</button>
        </>
      }
    >
      <p className="text-sm text-slate-600">Les SkillCoins versés à {resource.author} pour cette publication seront repris, même si son solde devient négatif. Les étudiants qui ont déjà payé ce document pourront toujours le télécharger. Ce retrait est définitif.</p>
    </Modal>
  );
};
