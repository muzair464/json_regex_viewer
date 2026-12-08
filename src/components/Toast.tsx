import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import type { ToastMessage } from '../types/playground';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2 pointer-events-none"
    >
      {toasts.map((toast) => {
        const styles = {
          success:
            'border-emerald-500/30 bg-white/95 text-emerald-900 dark:bg-slate-900/95 dark:text-emerald-200',
          error:
            'border-rose-500/30 bg-white/95 text-rose-900 dark:bg-slate-900/95 dark:text-rose-200',
          warning:
            'border-amber-500/30 bg-white/95 text-amber-900 dark:bg-slate-900/95 dark:text-amber-200',
          info: 'border-sky-500/30 bg-white/95 text-sky-900 dark:bg-slate-900/95 dark:text-sky-200',
        }[toast.type];

        const Icon = {
          success: CheckCircle2,
          error: AlertCircle,
          warning: AlertTriangle,
          info: Info,
        }[toast.type];

        const iconColor = {
          success: 'text-emerald-500',
          error: 'text-rose-500',
          warning: 'text-amber-500',
          info: 'text-sky-500',
        }[toast.type];

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm shadow-lg backdrop-blur-md transition-all ${styles}`}
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 opacity-60 transition hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
