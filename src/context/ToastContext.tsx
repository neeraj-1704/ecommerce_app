import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import type { ToastMessage } from '../types';
import { cn } from '../lib/utils';

interface ToastContextValue {
  showToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

/**
 * App-wide Toast Notifications System supporting:
 * - success / error / warning / info variants
 * - optional action button (e.g. "Undo")
 * - auto-dismiss progress bar & manual dismiss
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const duration = toast.durationMs ?? (toast.action ? 5000 : 3400);
      setToasts((prev) => [...prev.slice(-3), { ...toast, id, durationMs: duration }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, duration);
    },
    [dismissToast]
  );

  const value = useMemo(() => ({ showToast, dismissToast }), [showToast, dismissToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
      >
        {toasts.map((toast) => {
          const duration = toast.durationMs ?? 3400;
          return (
            <div
              key={toast.id}
              role="status"
              className={cn(
                'pointer-events-auto relative overflow-hidden rounded-xl border bg-white p-3.5 shadow-lg transition-all dark:bg-stone-900',
                toast.variant === 'success' && 'border-emerald-200 dark:border-emerald-800',
                toast.variant === 'error' && 'border-rose-200 dark:border-rose-800',
                toast.variant === 'warning' && 'border-amber-200 dark:border-amber-800',
                toast.variant === 'info' && 'border-stone-200 dark:border-stone-700'
              )}
            >
              <div className="flex items-start gap-3">
                {toast.variant === 'success' && (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                )}
                {toast.variant === 'error' && (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                )}
                {toast.variant === 'warning' && (
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500 dark:text-amber-400" />
                )}
                {toast.variant === 'info' && (
                  <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-600 dark:text-sky-400" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                    {toast.title}
                  </p>
                  {toast.description && (
                    <p className="mt-0.5 text-xs text-stone-600 dark:text-stone-400">
                      {toast.description}
                    </p>
                  )}
                  {toast.action && (
                    <button
                      type="button"
                      onClick={() => {
                        toast.action?.onClick();
                        dismissToast(toast.id);
                      }}
                      className="mt-2 inline-flex rounded-md bg-stone-100 px-2.5 py-1 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-50 dark:bg-stone-800 dark:text-emerald-300 dark:hover:bg-emerald-950"
                    >
                      {toast.action.label}
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss notification"
                  className="rounded-md p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Subtle auto-dismiss progress bar */}
              <div
                aria-hidden="true"
                className={cn(
                  'absolute bottom-0 left-0 h-0.5 w-full origin-left',
                  toast.variant === 'success' && 'bg-emerald-500',
                  toast.variant === 'error' && 'bg-rose-500',
                  toast.variant === 'warning' && 'bg-amber-500',
                  toast.variant === 'info' && 'bg-sky-500'
                )}
                style={{ animation: `toastProgress ${duration}ms linear forwards` }}
              />
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
