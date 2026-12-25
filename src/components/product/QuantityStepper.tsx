import { Minus, Plus, Trash2 } from 'lucide-react';
import { cn } from '../../lib/utils';

interface QuantityStepperProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (next: number) => void;
  size?: 'sm' | 'md';
  showTrashAtOne?: boolean;
  className?: string;
}

export function QuantityStepper({
  value,
  min = 0,
  max = 99,
  onChange,
  size = 'sm',
  showTrashAtOne = false,
  className,
}: QuantityStepperProps) {
  const isSm = size === 'sm';

  return (
    <div
      className={cn(
        'inline-flex items-center rounded-xl border border-emerald-200 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/60',
        isSm ? 'h-8' : 'h-10',
        className
      )}
    >
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label={value === 1 && showTrashAtOne ? 'Remove item' : 'Decrease quantity'}
        className={cn(
          'flex items-center justify-center text-emerald-700 transition-colors hover:bg-emerald-100 disabled:opacity-40 dark:text-emerald-300 dark:hover:bg-emerald-900',
          isSm ? 'h-full w-7 rounded-l-xl' : 'h-full w-9 rounded-l-xl'
        )}
      >
        {value === 1 && showTrashAtOne ? (
          <Trash2 className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
        ) : (
          <Minus className={isSm ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
        )}
      </button>
      <span
        className={cn(
          'select-none text-center font-semibold text-emerald-900 tabular-nums dark:text-emerald-100',
          isSm ? 'min-w-6 text-xs' : 'min-w-8 text-sm'
        )}
      >
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label="Increase quantity"
        className={cn(
          'flex items-center justify-center text-emerald-700 transition-colors hover:bg-emerald-100 disabled:opacity-40 dark:text-emerald-300 dark:hover:bg-emerald-900',
          isSm ? 'h-full w-7 rounded-r-xl' : 'h-full w-9 rounded-r-xl'
        )}
      >
        <Plus className={isSm ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
      </button>
    </div>
  );
}
