import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Leaf, Sparkles } from 'lucide-react';
import { loginSchema, type LoginFormValues } from '../lib/validators';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const { showToast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);

  const from = (location.state as { from?: string } | null)?.from || '/';

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberMe: true },
  });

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
      formErrors.email?.message || formErrors.password?.message || 'Please check your email and password.';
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
      navigate(from, { replace: true });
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

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-3xl border border-stone-200 bg-white p-7 shadow-sm sm:p-8 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
            <Leaf className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-stone-900 dark:text-stone-100">
            Sign in to FreshCart
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            Access your saved orders and faster checkout.
          </p>
        </div>

        <button
          type="button"
          onClick={fillDemo}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-emerald-300 bg-emerald-50/70 px-3 py-2 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Fill demo credentials (demo@freshcart.com)
        </button>

        {serverError && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="mt-5 space-y-4" noValidate>
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register('email')}
          />

          <Input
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
              className="h-4 w-4 rounded border-stone-300 text-emerald-600 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-800"
              {...register('rememberMe')}
            />
            Keep me signed in on this device
          </label>

          <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>
            Sign In
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-stone-500 dark:text-stone-400">
          New to FreshCart?{' '}
          <Link to="/register" className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
