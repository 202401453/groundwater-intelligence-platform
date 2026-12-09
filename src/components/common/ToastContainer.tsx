import { CheckCircle2, Info, X, AlertTriangle } from 'lucide-react';
import { ToastMessage } from '../../hooks/useToast';

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const styles =
          toast.variant === 'error'
            ? 'bg-[#FBEFEE] border-[#EABEB8] text-[#922F24]'
            : toast.variant === 'info'
              ? 'bg-[#EEF3F8] border-[#C9D7E6] text-[#163A5F]'
              : 'bg-[#ECF5F0] border-[#C4E1D1] text-[#215C42]';

        const Icon =
          toast.variant === 'error'
            ? AlertTriangle
            : toast.variant === 'info'
              ? Info
              : CheckCircle2;

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border p-3.5 shadow-md ${styles}`}
          >
            <Icon className="h-4 w-4 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold">{toast.title}</p>
              {toast.description && (
                <p className="text-xs opacity-90 mt-0.5">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
