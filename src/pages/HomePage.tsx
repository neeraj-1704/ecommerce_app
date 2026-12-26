import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Clock, Leaf, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { useCategories, useProducts } from '../hooks/useQueries';
import { ProductCard } from '../components/product/ProductCard';
import { ProductCardSkeleton } from '../components/ui/Skeleton';
import { Button } from '../components/ui/Button';

export default function HomePage() {
  const { t } = useTranslation();
  const { data: categories = [] } = useCategories();
  // Single cached query instead of two parallel fetches on first load
  const { data: allProducts = [], isLoading } = useProducts();

  const featured = useMemo(
    () =>
      [...allProducts]
        .sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)))
        .slice(0, 8),
    [allProducts]
  );

  const bestDeals = useMemo(
    () =>
      allProducts
        .filter((p) => p.originalPrice && p.originalPrice > p.price)
        .sort((a, b) => {
          const da = (a.originalPrice! - a.price) / a.originalPrice!;
          const db = (b.originalPrice! - b.price) / b.originalPrice!;
          return db - da;
        })
        .slice(0, 4),
    [allProducts]
  );

  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-6 sm:px-6 sm:py-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-700 text-white shadow-lg">
        <div className="grid items-center gap-8 p-7 sm:p-10 lg:grid-cols-12 lg:p-14">
          <div className="relative z-10 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold text-emerald-50 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              {t('hero.badge')}
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl lg:leading-[1.1]">
              {t('hero.title')}
            </h1>
            <p className="mt-4 max-w-xl text-sm text-emerald-100 sm:text-base">
              {t('hero.subtitle')}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/products">
                <Button
                  size="lg"
                  className="bg-white text-emerald-800 hover:bg-emerald-50"
                >
                  {t('hero.shopNow')}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/products?organic=true">
                <Button
                  size="lg"
                  variant="ghost"
                  className="border border-white/30 text-white hover:bg-white/10"
                >
                  <Leaf className="h-4 w-4" />
                  {t('hero.browseOrganic')}
                </Button>
              </Link>
            </div>
          </div>

          <div className="relative hidden lg:col-span-5 lg:block">
            <div className="relative overflow-hidden rounded-2xl border border-white/20 shadow-2xl">
              <img
                src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=75"
                alt="Fresh grocery produce display"
                fetchPriority="high"
                decoding="async"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
            <div className="absolute -bottom-4 -left-4 rounded-2xl border border-stone-100 bg-white px-4 py-3 text-stone-900 shadow-xl">
              <p className="text-xs font-medium text-stone-500">First order promo</p>
              <p className="text-sm font-extrabold text-emerald-700">FRESH10 → 10% OFF</p>
            </div>
          </div>
        </div>
      </section>

      {/* Value props */}
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          {
            icon: Clock,
            title: '30-Minute Express',
            desc: 'Pick a delivery window that fits your schedule.',
          },
          {
            icon: ShieldCheck,
            title: 'Quality Guaranteed',
            desc: 'Hand-checked freshness on every single item.',
          },
          {
            icon: Truck,
            title: 'Free Over $35',
            desc: 'Simple pricing with no surprise packing fees.',
          },
        ].map(({ icon: Icon, title, desc }) => (
          <div
            key={title}
            className="flex items-start gap-3.5 rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400">
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">{title}</h3>
              <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">{desc}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Categories grid */}
      <section>
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-stone-900 sm:text-2xl dark:text-stone-100">
              {t('sections.shopByCategory')}
            </h2>
            <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
              {t('sections.shopByCategorySub')}
            </p>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300"
          >
            {t('sections.viewAll')}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/products?category=${cat.id}`}
              className="group flex flex-col items-center rounded-2xl border border-stone-200 bg-white p-3.5 text-center transition-all hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-sm dark:border-stone-800 dark:bg-stone-900 dark:hover:border-emerald-700"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-50 text-2xl transition-transform group-hover:scale-110 dark:bg-stone-800">
                {cat.icon}
              </span>
              <span className="mt-2.5 text-xs font-semibold text-stone-800 group-hover:text-emerald-700 dark:text-stone-200 dark:group-hover:text-emerald-400">
                {cat.name}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section>
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-stone-900 sm:text-2xl dark:text-stone-100">
              {t('sections.weeklyFavorites')}
            </h2>
            <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
              {t('sections.weeklyFavoritesSub')}
            </p>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300"
          >
            Shop all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : featured.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
        </div>
      </section>

      {/* Deals of the day */}
      <section className="rounded-3xl border border-amber-200/70 bg-amber-50/60 p-5 sm:p-8 dark:border-amber-900/60 dark:bg-amber-950/25">
        <div className="flex items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              {t('sections.limitedSavings')}
            </span>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-stone-900 sm:text-2xl dark:text-stone-100">
              {t('sections.bestDeals')}
            </h2>
          </div>
          <Link
            to="/products?sort=discount"
            className="inline-flex items-center gap-1 text-sm font-semibold text-amber-800 hover:text-amber-950 dark:text-amber-400 dark:hover:text-amber-300"
          >
            All deals
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : bestDeals.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      </section>
    </div>
  );
}
