import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-20 text-center">
      <p className="text-6xl font-extrabold text-emerald-600 dark:text-emerald-400">404</p>
      <h1 className="mt-3 text-2xl font-bold text-stone-900 dark:text-stone-100">Page not found</h1>
      <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
        Looks like this aisle doesn&apos;t exist. Head back home to continue shopping.
      </p>
      <Link to="/" className="mt-6">
        <Button>Back to FreshCart</Button>
      </Link>
    </div>
  );
}
