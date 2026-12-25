import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center dark:border-stone-700 dark:bg-stone-900',
        className
      )}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400">
        {icon}
      </div>
      <h3 className="mt-4 text-lg font-bold text-stone-900 dark:text-stone-100">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-stone-500 dark:text-stone-400">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
