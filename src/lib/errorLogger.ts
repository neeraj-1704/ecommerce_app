/**
 * Sentry-ready error logging service.
 * To connect real Sentry in production:
 *   1. npm install @sentry/react
 *   2. Initialize Sentry.init({ dsn: import.meta.env.VITE_SENTRY_DSN })
 *   3. Call Sentry.captureException(error, { extra: context }) inside logError()
 */

export interface ErrorLogEntry {
  id: string;
  message: string;
  stack?: string;
  source: 'boundary' | 'window' | 'promise' | 'api';
  timestamp: string;
  context?: Record<string, unknown>;
}

const errorBuffer: ErrorLogEntry[] = [];

export function logError(
  error: unknown,
  source: ErrorLogEntry['source'],
  context?: Record<string, unknown>
): ErrorLogEntry {
  const err = error instanceof Error ? error : new Error(String(error));
  const entry: ErrorLogEntry = {
    id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    message: err.message || 'Unknown error',
    stack: err.stack,
    source,
    timestamp: new Date().toISOString(),
    context,
  };

  errorBuffer.unshift(entry);
  if (errorBuffer.length > 25) errorBuffer.pop();

  if (import.meta.env.DEV) {
    console.error(`[ErrorLogger:${source}]`, entry.message, context ?? '');
  }

  return entry;
}

export function getRecentErrors(): readonly ErrorLogEntry[] {
  return errorBuffer;
}

export function installGlobalErrorHandlers(): () => void {
  const onError = (event: ErrorEvent) => {
    logError(event.error ?? event.message, 'window', {
      filename: event.filename,
      lineno: event.lineno,
    });
  };

  const onUnhandledRejection = (event: PromiseRejectionEvent) => {
    logError(event.reason, 'promise');
  };

  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onUnhandledRejection);

  return () => {
    window.removeEventListener('error', onError);
    window.removeEventListener('unhandledrejection', onUnhandledRejection);
  };
}
