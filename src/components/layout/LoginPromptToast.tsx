import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Leaf, Sparkles, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { loginSchema, type LoginFormValues } from '../../lib/validators';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';

const DISMISS_KEY = 'freshcart_login_toast_dismissed_v1';

/**
 * Drops down a full floating login form toaster shortly after landing on the app
 * when the visitor is not signed in yet.
 */
export function LoginPromptToast() {
  const { isAuthenticated, login } = useAuth();
  const { showToast } = useToast();
  const { pathname } = useLocation();
  const [visible, setVisible] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const isAuthPage = pathname === '/login' || pathname === '/register';

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberMe: true },
  });

  useEffect(() => {
    if (isAuthenticated || isAuthPage) {
      setVisible(false);
      return;
    }

    try {
      if (sessionStorage.getItem(DISMISS_KEY) === 'true') return;
    } catch {
      // ignore storage errors
    }

    const timer = window.setTimeout(() => {
      setVisible(true);
    }, 600);

    return () => window.clearTimeout(timer);
  }, [isAuthenticated, isAuthPage]);

  const handleDismiss = () => {
    setVisible(false);
    try {
      sessionStorage.setItem(DISMISS_KEY, 'true');
    } catch {
      // ignore storage errors
    }
  };

  const fillDemo = () => {
    setValue('email', 'demo@freshcart.com', { shouldValidate: true });
    setValue('password', 'password123', { shouldValidate: true });
    setServerError(null);
    showToast({
      variant: 'info',
      title: 'Demo credentials filled',
      description: 'Click Sign In to continue.',
    });
  };

  const onInvalid = (formErrors: typeof errors) => {
    const firstMessage =
      formErrors.email?.message ||
      formErrors.password?.message ||
      'Please check your email and password.';
    showToast({
      variant: 'error',
      title: 'Invalid login details',
      description: firstMessage,
    });
  };

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const user = await login(values.email, values.password);
      showToast({
        variant: 'success',
        title: `Welcome back, ${user.name.split(' ')[0]}!`,
        description: 'You are now signed in to FreshCart.',
      });
      reset();
      setVisible(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to sign in';
      setServerError(message);
      showToast({
        variant: 'error',
        title: 'Sign in failed',
        description: message,
      });
    }
  };

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible]);

  if (!visible || isAuthenticated || isAuthPage) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sign in"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-stone-900/45 backdrop-blur-[2px]"
        onClick={handleDismiss}
      />

      <div className="relative z-10 w-full max-w-sm animate-[dropIn_0.35s_ease-out] overflow-hidden rounded-3xl border border-stone-200 bg-white p-5 shadow-2xl dark:border-stone-700 dark:bg-stone-900">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <Leaf className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-stone-900 dark:text-stone-100">
                Sign in to FreshCart
              </h2>
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                Faster checkout &amp; saved orders
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Close login toaster"
            className="rounded-lg p-1 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* One-click demo fill */}
        <button
          type="button"
          onClick={fillDemo}
          className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-emerald-300 bg-emerald-50/70 px-3 py-1.5 text-[11px] font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Fill demo credentials (demo@freshcart.com)
        </button>

        {serverError && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
            {serverError}
          </div>
        )}

        {/* Full login form */}
        <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="mt-3.5 space-y-3" noValidate>
          <Input
            id="toast-login-email"
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register('email')}
          />

          <Input
            id="toast-login-password"
            label="Password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            error={errors.password?.message}
            {...register('password')}
          />

          <label className="flex items-center gap-2 text-xs font-medium text-stone-600 dark:text-stone-400">
            <input
              type="checkbox"
              className="h-3.5 w-3.5 rounded border-stone-300 text-emerald-600 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-800"
              {...register('rememberMe')}
            />
            Keep me signed in on this device
          </label>

          <Button type="submit" size="md" className="w-full" isLoading={isSubmitting}>
            Sign In
          </Button>
        </form>

        <p className="mt-3.5 text-center text-xs text-stone-500 dark:text-stone-400">
          New to FreshCart?{' '}
          <Link
            to="/register"
            onClick={handleDismiss}
            className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
