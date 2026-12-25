import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Leaf, Loader2, Search, SlidersHorizontal, X } from 'lucide-react';
import { useCategories, useProducts } from '../hooks/useQueries';
import { useDebounce } from '../hooks/useDebounce';
import type { CategoryId, SortOption } from '../types';
import { CategoryPills } from '../components/product/CategoryPills';
import { ProductCard } from '../components/product/ProductCard';
import { ProductCardSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { Button } from '../components/ui/Button';

const PAGE_SIZE = 12;

const PRICE_PRESETS: Array<{ label: string; min?: string; max?: string }> = [
  { label: 'Any price' },
  { label: 'Under $4', max: '4' },
  { label: '$4 – $8', min: '4', max: '8' },
  { label: 'Over $8', min: '8' },
];

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const categoryParam = (searchParams.get('category') as CategoryId | 'all') || 'all';
  const sortParam = (searchParams.get('sort') as SortOption) || 'featured';
  const organicParam = searchParams.get('organic') === 'true';
  const inStockParam = searchParams.get('inStock') === 'true';
  const queryParam = searchParams.get('q') || '';
  const minPriceParam = searchParams.get('minPrice') || '';
  const maxPriceParam = searchParams.get('maxPrice') || '';

  const [searchInput, setSearchInput] = useState(queryParam);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const debouncedSearch = useDebounce(searchInput, 260);

  // Sync URL query param -> input when navigating via header search
  useEffect(() => {
    setSearchInput(queryParam);
  }, [queryParam]);

  // Reset pagination whenever filters/search/sort change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [categoryParam, sortParam, organicParam, inStockParam, queryParam, minPriceParam, maxPriceParam]);

  // Sync debounced input -> URL query param
  useEffect(() => {
    if (debouncedSearch === queryParam) return;
    const next = new URLSearchParams(searchParams);
    if (debouncedSearch.trim()) {
      next.set('q', debouncedSearch.trim());
    } else {
      next.delete('q');
    }
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all' || value === 'false') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next);
  };

  const applyPricePreset = (min?: string, max?: string) => {
    const next = new URLSearchParams(searchParams);
    if (min) next.set('minPrice', min);
    else next.delete('minPrice');
    if (max) next.set('maxPrice', max);
    else next.delete('maxPrice');
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const parsedMin = minPriceParam !== '' && !Number.isNaN(Number(minPriceParam)) ? Number(minPriceParam) : undefined;
  const parsedMax = maxPriceParam !== '' && !Number.isNaN(Number(maxPriceParam)) ? Number(maxPriceParam) : undefined;

  const { data: categories = [] } = useCategories();
  const { data: products = [], isLoading, isFetching, isError, refetch } = useProducts({
    category: categoryParam,
    query: queryParam,
    sort: sortParam,
    organicOnly: organicParam,
    inStockOnly: inStockParam,
    minPrice: parsedMin,
    maxPrice: parsedMax,
  });

  const hasActiveFilters =
    categoryParam !== 'all' ||
    Boolean(queryParam) ||
    organicParam ||
    inStockParam ||
    minPriceParam !== '' ||
    maxPriceParam !== '';

  const activeCategoryName =
    categoryParam === 'all'
      ? 'All Groceries & Essentials'
      : categories.find((c) => c.id === categoryParam)?.name ?? 'Products';

  const visibleProducts = products.slice(0, visibleCount);
  const hasMore = visibleCount < products.length;

  // Infinite scroll using native IntersectionObserver
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || isLoading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsLoadingMore(true);
          window.setTimeout(() => {
            setVisibleCount((prev) => Math.min(prev + PAGE_SIZE, products.length));
            setIsLoadingMore(false);
          }, 180);
        }
      },
      { rootMargin: '250px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, isLoading, products.length, visibleCount]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-100">
            {activeCategoryName}
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            {isLoading ? 'Loading products...' : `${products.length} item${products.length === 1 ? '' : 's'} found`}
            {queryParam && (
              <>
                {' '}
                for <span className="font-semibold text-stone-800 dark:text-stone-200">&ldquo;{queryParam}&rdquo;</span>
              </>
            )}
            {isFetching && !isLoading && (
              <span className="ml-2 text-xs text-emerald-600 dark:text-emerald-400">Updating...</span>
            )}
          </p>
        </div>

        {/* Inline search */}
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Filter in catalog..."
            className="h-10 w-full rounded-xl border border-stone-200 bg-white pl-9 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:ring-emerald-900/50"
          />
        </div>
      </div>

      {/* Category pills */}
      <div className="mt-6">
        <CategoryPills
          categories={categories}
          selected={categoryParam}
          onSelect={(id) => updateParam('category', id)}
        />
      </div>

      {/* Filter toolbar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-3 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 dark:text-stone-400">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters:
          </span>

          <button
            type="button"
            onClick={() => updateParam('organic', organicParam ? null : 'true')}
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
              organicParam
                ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                : 'border-stone-200 text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800'
            }`}
          >
            <Leaf className="h-3 w-3" />
            Organic only
          </button>

          <button
            type="button"
            onClick={() => updateParam('inStock', inStockParam ? null : 'true')}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
              inStockParam
                ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                : 'border-stone-200 text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800'
            }`}
          >
            In stock only
          </button>

          <span className="mx-1 hidden h-4 w-px bg-stone-200 sm:inline-block dark:bg-stone-700" />

          {/* Price filter presets (URL-synced) */}
          <div className="flex flex-wrap items-center gap-1.5">
            {PRICE_PRESETS.map((preset) => {
              const isActive =
                (preset.min ?? '') === minPriceParam && (preset.max ?? '') === maxPriceParam;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPricePreset(preset.min, preset.max)}
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                    isActive
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-stone-200 text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
            >
              <X className="h-3 w-3" />
              Clear all
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="sort-select" className="text-xs font-semibold text-stone-500 dark:text-stone-400">
            Sort by
          </label>
          <select
            id="sort-select"
            value={sortParam}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="h-8 rounded-lg border border-stone-200 bg-stone-50 px-2.5 text-xs font-medium text-stone-800 focus:border-emerald-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
          >
            <option value="featured">Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
            <option value="discount">Biggest Discount</option>
          </select>
        </div>
      </div>

      {/* Results grid */}
      <div className="mt-6">
        {isError ? (
          <EmptyState
            icon={<Search className="h-7 w-7" />}
            title="Could not load products"
            description="Something went wrong while fetching the grocery catalog."
            action={<Button onClick={() => refetch()}>Retry</Button>}
          />
        ) : isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: PAGE_SIZE }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            icon={<Search className="h-7 w-7" />}
            title="No matching products"
            description="Try adjusting your search query or clearing some active filters."
            action={<Button onClick={clearAllFilters}>Reset Filters</Button>}
          />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {visibleProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            {/* Infinite scroll sentinel & fallback button */}
            <div ref={sentinelRef} className="mt-10 flex flex-col items-center gap-3">
              <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                Showing {visibleProducts.length} of {products.length} products
              </p>

              {hasMore ? (
                <div className="flex items-center gap-3">
                  {isLoadingMore && (
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading more products…
                    </span>
                  )}
                  <Button
                    variant="outline"
                    size="md"
                    disabled={isLoadingMore}
                    onClick={() => setVisibleCount((prev) => Math.min(prev + PAGE_SIZE, products.length))}
                  >
                    Load more ({products.length - visibleProducts.length} remaining)
                  </Button>
                </div>
              ) : (
                <p className="rounded-full bg-stone-100 px-4 py-1.5 text-xs font-medium text-stone-500 dark:bg-stone-800 dark:text-stone-400">
                  You&apos;ve reached the end — all {products.length} products shown
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
