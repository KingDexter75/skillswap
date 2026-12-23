import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cx } from '@/lib/format';

const WIDTH = { md: 'sm:max-w-lg', lg: 'sm:max-w-2xl', xl: 'sm:max-w-5xl' };

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: keyof typeof WIDTH;
}

export const Modal = ({ open, onClose, title, description, children, footer, size = 'md' }: ModalProps) => {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="modal modal-bottom sm:modal-middle"
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className={cx('modal-box rounded-xl border border-base-300 p-0', WIDTH[size])}>
        <div className="flex items-start justify-between gap-4 border-b border-base-300 px-6 py-4">
          <div>
            <h2 id={titleId} className="text-lg font-bold text-ink-900">{title}</h2>
            {description && <p id={descId} className="mt-0.5 text-sm text-slate-500">{description}</p>}
          </div>
          <button type="button" className="btn btn-ghost btn-sm btn-square" onClick={onClose} aria-label="Fermer la fenêtre">
            <X className="size-4" />
          </button>
        </div>
        <div className="max-h-[65vh] overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-base-300 bg-base-200/60 px-6 py-4">{footer}</div>}
      </div>
      <form method="dialog" className="modal-backdrop bg-ink-900/40">
        <button type="submit" aria-label="Fermer">fermer</button>
      </form>
    </dialog>
  );
};
