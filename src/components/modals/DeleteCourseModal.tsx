import type { Course } from '@/types/courses';
import { useAppData } from '@/context/AppData';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

export const DeleteCourseModal = ({ course, onClose, onDeleted }: { course: Course; onClose: () => void; onDeleted: () => void }) => {
  const { dispatch } = useAppData();
  const { notify } = useToast();
  const remove = async () => {
    onClose();
    if (!(await dispatch({ type: 'course/remove', id: course.id }))) return;
    notify(`Formation « ${course.title} » supprimée.`);
    onDeleted();
  };
  return (
    <Modal
      open
      onClose={onClose}
      title={`Supprimer « ${course.title} » ?`}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Annuler</button>
          <button type="button" className="btn btn-error" onClick={() => void remove()}>Supprimer</button>
        </>
      }
    >
      <p className="text-sm text-slate-600">Ses vidéos, ses ressources, ses votes et ses commentaires seront effacés définitivement, ainsi que la progression des étudiants. Vos SkillCoins déjà gagnés sont conservés.</p>
    </Modal>
  );
};
