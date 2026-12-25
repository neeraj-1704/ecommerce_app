import type { Category, CategoryId } from '../../types';
import { cn } from '../../lib/utils';

interface CategoryPillsProps {
  categories: Category[];
  selected: CategoryId | 'all';
  onSelect: (id: CategoryId | 'all') => void;
}

export function CategoryPills({ categories, selected, onSelect }: CategoryPillsProps) {
  return (
    <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
      <button
        type="button"
        onClick={() => onSelect('all')}
        className={cn(
          'shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors',
          selected === 'all'
            ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
            : 'border-stone-200 bg-white text-stone-700 hover:border-emerald-300 hover:bg-emerald-50/50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:border-emerald-700 dark:hover:bg-stone-800'
        )}
      >
        All Items
      </button>
      {categories.map((cat) => (
        <button
          key={cat.id}
          type="button"
          onClick={() => onSelect(cat.id)}
          className={cn(
            'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors',
            selected === cat.id
              ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
              : 'border-stone-200 bg-white text-stone-700 hover:border-emerald-300 hover:bg-emerald-50/50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:border-emerald-700 dark:hover:bg-stone-800'
          )}
        >
          <span>{cat.icon}</span>
          <span>{cat.name}</span>
        </button>
      ))}
    </div>
  );
}
