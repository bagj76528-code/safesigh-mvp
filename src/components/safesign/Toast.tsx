import { AlertCircle, Check } from 'lucide-react';

export interface ToastState {
  id: number;
  message: string;
  variant: 'success' | 'error';
}

export interface ToastProps {
  toast: ToastState | null;
}

export function Toast({ toast }: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4"
    >
      {toast ? (
        <div
          key={toast.id}
          className={`pointer-events-auto inline-flex max-w-md items-center gap-2 rounded-full px-4 py-3 text-sm font-semibold shadow-lg ring-1 backdrop-blur-md ${
            toast.variant === 'error'
              ? 'bg-rose-700/95 text-white ring-rose-800/30'
              : 'bg-slate-900/95 text-white ring-slate-900/10'
          }`}
        >
          {toast.variant === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          )}
          <span>{toast.message}</span>
        </div>
      ) : null}
    </div>
  );
}
