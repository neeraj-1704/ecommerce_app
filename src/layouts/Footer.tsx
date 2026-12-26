import { Leaf } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-stone-200 bg-white transition-colors dark:border-stone-800 dark:bg-stone-900">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <Leaf className="h-4 w-4" />
            </span>
            <span className="text-lg font-extrabold text-stone-900 dark:text-stone-100">
              Fresh<span className="text-emerald-600 dark:text-emerald-400">Cart</span>
            </span>
          </Link>
          <p className="mt-3 text-sm leading-relaxed text-stone-500 dark:text-stone-400">
            Farm-fresh produce, dairy, bakery, and everyday household essentials delivered to your
            doorstep in 30 minutes.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Shop Categories</h4>
          <ul className="mt-3 space-y-2 text-sm text-stone-500 dark:text-stone-400">
            <li><Link to="/products?category=fruits-veg" className="hover:text-emerald-700 dark:hover:text-emerald-400">Fruits & Vegetables</Link></li>
            <li><Link to="/products?category=dairy-eggs" className="hover:text-emerald-700 dark:hover:text-emerald-400">Dairy & Eggs</Link></li>
            <li><Link to="/products?category=bakery" className="hover:text-emerald-700 dark:hover:text-emerald-400">Bakery & Bread</Link></li>
            <li><Link to="/products?category=pantry" className="hover:text-emerald-700 dark:hover:text-emerald-400">Pantry Staples</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Customer Care</h4>
          <ul className="mt-3 space-y-2 text-sm text-stone-500 dark:text-stone-400">
            <li><Link to="/orders" className="hover:text-emerald-700 dark:hover:text-emerald-400">Track Your Order</Link></li>
            <li><Link to="/wishlist" className="hover:text-emerald-700 dark:hover:text-emerald-400">Saved Wishlist</Link></li>
            <li><Link to="/cart" className="hover:text-emerald-700 dark:hover:text-emerald-400">View Cart</Link></li>
            <li><Link to="/login" className="hover:text-emerald-700 dark:hover:text-emerald-400">Sign In / Register</Link></li>
            <li className="text-stone-400 dark:text-stone-500">Promo codes: FRESH10, SAVE20</li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Built With</h4>
          <ul className="mt-3 space-y-1.5 text-sm text-stone-500 dark:text-stone-400">
            <li>React 19 + TypeScript (Strict)</li>
            <li>React Router + TanStack Query</li>
            <li>Context API + Zustand</li>
            <li>React Hook Form + Zod + Tailwind</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-stone-100 py-4 text-center text-xs text-stone-400 dark:border-stone-800 dark:text-stone-500">
        © {new Date().getFullYear()} FreshCart — Demo E-Commerce Store built for React + TypeScript mastery.
      </div>
    </footer>
  );
}
