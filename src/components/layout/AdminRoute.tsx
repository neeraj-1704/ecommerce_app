import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/Button';

/**
 * Role-based route guard for admin-only pages.
 * Unauthenticated users go to /login; non-admin customers see 403 Access Denied.
 */
export function AdminRoute() {
  const { isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 py-16 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
          <ShieldAlert className="h-7 w-7" />
        </span>
        <p className="mt-4 text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
          403 • Forbidden
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-stone-900 dark:text-stone-100">
          Admin access required
        </h1>
        <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
          Your current account does not have permission to view the store admin dashboard.
        </p>
        <Link to="/" className="mt-6">
          <Button>Back to Store</Button>
        </Link>
      </div>
    );
  }

  return <Outlet />;
}
