import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react';

type ToastKind = 'success' | 'info' | 'error';
interface ToastEntry { id: number; message: string; kind: ToastKind }
interface ToastContextValue { notify: (message: string, kind?: ToastKind) => void }

const ToastContext = createContext<ToastContextValue | null>(null);

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);

  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const notify = useCallback(
    (message: string, kind: ToastKind = 'success') => {
      const id = Date.now() + Math.random();
      setToasts((list) => [...list, { id, message, kind }]);
      window.setTimeout(() => dismiss(id), 3500);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ notify }), [notify]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast toast-end toast-bottom z-[1000] max-lg:bottom-16" role="status" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className="alert border border-base-300 bg-base-100 text-sm shadow-lift">
            {toast.kind === 'success' ? (
              <CheckCircle2 className="size-5 text-success" aria-hidden="true" />
            ) : toast.kind === 'error' ? (
              <CircleAlert className="size-5 text-error" aria-hidden="true" />
            ) : (
              <Info className="size-5 text-info" aria-hidden="true" />
            )}
            <span className="text-ink-900">{toast.message}</span>
            <button type="button" className="btn btn-ghost btn-xs btn-square" onClick={() => dismiss(toast.id)} aria-label="Fermer la notification">
              <X className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastContextValue => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast doit être utilisé dans <ToastProvider>.');
  return ctx;
};
