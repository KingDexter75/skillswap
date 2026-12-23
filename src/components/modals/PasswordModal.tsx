import { useState, type FormEvent } from 'react';
import { validatePassword } from '@/domain/registration';
import { changePassword } from '@/lib/api';
import { PasswordField } from '@/components/auth/PasswordField';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

export const PasswordModal = ({ onClose }: { onClose: () => void }) => {
  const { notify } = useToast();
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<ReturnType<typeof validatePassword>>({});
  const [refusal, setRefusal] = useState('');
  const [sending, setSending] = useState(false);

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const problems = validatePassword(password, confirm);
    setErrors(problems);
    setRefusal(current ? '' : 'Indiquez votre mot de passe actuel.');
    if (!current || Object.keys(problems).length) return;
    setSending(true);
    try {
      await changePassword(current, password);
      notify('Mot de passe modifié. Vos autres appareils ont été déconnectés.');
      onClose();
    } catch (problem) {
      setRefusal((problem as Error).message);
      setSending(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Changer le mot de passe"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Annuler</button>
          <button type="submit" form="password-form" className="btn btn-primary" disabled={sending}>Enregistrer</button>
        </>
      }
    >
      <form id="password-form" className="space-y-4" onSubmit={(e) => void save(e)} noValidate>
        <PasswordField label="Mot de passe actuel" value={current} onChange={setCurrent} autoComplete="current-password" />
        <PasswordField label="Nouveau mot de passe" value={password} onChange={setPassword} error={errors.password} autoComplete="new-password" />
        <PasswordField label="Confirmer le nouveau mot de passe" value={confirm} onChange={setConfirm} error={errors.confirm} autoComplete="new-password" />
        {refusal && <p className="text-sm font-medium text-error" role="alert">{refusal}</p>}
      </form>
    </Modal>
  );
};
