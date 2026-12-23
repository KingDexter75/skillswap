import type { Skill } from '@/types/skillswap';
import { useAppData } from '@/context/AppData';
import type { SkillList } from '@/context/reducer';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

export const DeleteSkillModal = ({ list, skill, onClose }: { list: SkillList; skill: Skill; onClose: () => void }) => {
  const { dispatch } = useAppData();
  const { notify } = useToast();
  const remove = () => {
    void dispatch({ type: 'skill/remove', list, id: skill.id }).then((ok) => { if (ok) notify(`Compétence « ${skill.name} » supprimée.`); });
    onClose();
  };
  return (
    <Modal
      open
      onClose={onClose}
      title={`Supprimer « ${skill.name} » ?`}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Annuler</button>
          <button type="button" className="btn btn-error" onClick={remove}>Supprimer</button>
        </>
      }
    >
      <p className="text-sm text-slate-600">Cette compétence disparaîtra de votre profil{skill.validation === 'declared' ? '.' : ', avec sa validation : il faudrait repasser le test.'}</p>
    </Modal>
  );
};
