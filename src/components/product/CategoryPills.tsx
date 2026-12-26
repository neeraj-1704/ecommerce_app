import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Category, CategoryId } from '../../types';
import { cn } from '../../lib/utils';

interface CategoryPillsProps {
  categories: Category[];
  selected: CategoryId | 'all';
  onSelect: (id: CategoryId | 'all') => void;
}

export function CategoryPills({ categories, selected, onSelect }: CategoryPillsProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollButtons = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    updateScrollButtons();

    const onScroll = () => updateScrollButtons();
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', updateScrollButtons);

    // Support vertical mouse-wheel scrolling horizontally across the pill bar on desktop
    const onWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      el.removeEventListener('scroll', onScroll);
      el.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', updateScrollButtons);
    };
  }, [categories, updateScrollButtons]);

  const scrollByAmount = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction === 'left' ? -260 : 260,
      behavior: 'smooth',
    });
  };

  return (
    <div className="relative flex items-center">
      {/* Left scroll arrow + fade */}
      {canScrollLeft && (
        <div className="absolute left-0 top-0 bottom-0 z-10 flex items-center bg-gradient-to-r from-stone-50 via-stone-50/95 to-transparent pr-5 dark:from-stone-950 dark:via-stone-950/95">
          <button
            type="button"
            onClick={() => scrollByAmount('left')}
            aria-label="Scroll categories left"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-700 shadow-md transition-all duration-150 hover:scale-105 hover:bg-stone-50 hover:text-emerald-700 active:scale-95 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Scrollable pills strip */}
      <div
        ref={scrollRef}
        className="no-scrollbar flex w-full gap-2 overflow-x-auto scroll-smooth py-1"
      >
        <button
          type="button"
          onClick={() => onSelect('all')}
          className={cn(
            'shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-all duration-150 active:scale-95',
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
              'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-medium transition-all duration-150 active:scale-95',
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

      {/* Right scroll arrow + fade */}
      {canScrollRight && (
        <div className="absolute right-0 top-0 bottom-0 z-10 flex items-center bg-gradient-to-l from-stone-50 via-stone-50/95 to-transparent pl-5 dark:from-stone-950 dark:via-stone-950/95">
          <button
            type="button"
            onClick={() => scrollByAmount('right')}
            aria-label="Scroll categories right"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-700 shadow-md transition-all duration-150 hover:scale-105 hover:bg-stone-50 hover:text-emerald-700 active:scale-95 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
