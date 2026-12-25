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
      className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4"
    >
      {toast ? (
        <div
          key={toast.id}
          className={`pointer-events-auto inline-flex max-w-md items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-medium ${
            toast.variant === 'error'
              ? 'border-red-700 bg-red-600 text-white'
              : 'border-slate-800 bg-slate-900 text-white'
          }`}
        >
          {toast.variant === 'error' ? (
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <Check
              className="h-3.5 w-3.5 shrink-0 text-emerald-400"
              aria-hidden="true"
            />
          )}
          <span>{toast.message}</span>
        </div>
      ) : null}
    </div>
  );
}
