import { Heart, Leaf, Plus, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Product } from '../../types';
import { cn, formatCurrency, getDiscountPercent } from '../../lib/utils';
import { useCartStore } from '../../store/useCartStore';
import { useWishlistStore } from '../../store/useWishlistStore';
import { useToast } from '../../context/ToastContext';
import { QuantityStepper } from './QuantityStepper';

export function ProductCard({ product }: { product: Product }) {
  const quantity = useCartStore(
    (state) => state.items.find((i) => i.product.id === product.id)?.quantity ?? 0
  );
  const addItem = useCartStore((state) => state.addItem);
  const updateQuantity = useCartStore((state) => state.updateQuantity);

  const isWishlisted = useWishlistStore((state) => state.productIds.includes(product.id));
  const toggleWishlist = useWishlistStore((state) => state.toggle);
  const { showToast } = useToast();

  const discountPercent = getDiscountPercent(product.price, product.originalPrice);

  const handleAdd = () => {
    addItem(product, 1);
    showToast({
      variant: 'success',
      title: 'Added to cart',
      description: `${product.name} (${product.unit})`,
    });
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-white transition-all duration-200 hover:-translate-y-1 hover:border-emerald-300 hover:shadow-lg dark:border-stone-800 dark:bg-stone-900 dark:hover:border-emerald-700">
      <div className="relative overflow-hidden bg-stone-100 dark:bg-stone-800">
        <Link to={`/products/${product.slug}`} className="block aspect-[4/3] w-full overflow-hidden">
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>

        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {discountPercent && (
            <span className="rounded-lg bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white shadow-sm">
              -{discountPercent}%
            </span>
          )}
          {product.isOrganic && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/95 px-2 py-0.5 text-[11px] font-semibold text-white shadow-sm">
              <Leaf className="h-3 w-3" />
              Organic
            </span>
          )}
          {!product.inStock && (
            <span className="rounded-lg bg-stone-900/85 px-2 py-0.5 text-[11px] font-semibold text-white">
              Out of stock
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-stone-500 shadow-sm backdrop-blur transition-all duration-150 hover:scale-110 hover:text-rose-500 active:scale-90"
        >
          <Heart
            className={cn('h-4 w-4', isWishlisted && 'fill-rose-500 text-rose-500')}
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-3.5">
        <div className="flex items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
          <span className="truncate font-medium">{product.brand}</span>
          <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-amber-600 dark:text-amber-400">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <Link
          to={`/products/${product.slug}`}
          className="mt-1 line-clamp-2 text-sm font-semibold text-stone-900 transition-colors hover:text-emerald-700 dark:text-stone-100 dark:hover:text-emerald-400"
        >
          {product.name}
        </Link>

        <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">{product.unit}</p>

        <div className="mt-auto flex items-end justify-between gap-2 pt-3.5">
          <div>
            <p className="text-base font-bold text-stone-900 tabular-nums dark:text-stone-100">
              {formatCurrency(product.price)}
            </p>
            {product.originalPrice && (
              <p className="text-xs text-stone-400 line-through tabular-nums dark:text-stone-500">
                {formatCurrency(product.originalPrice)}
              </p>
            )}
          </div>

          {!product.inStock ? (
            <span className="rounded-lg bg-stone-100 px-2.5 py-1.5 text-xs font-semibold text-stone-500 dark:bg-stone-800 dark:text-stone-400">
              Sold out
            </span>
          ) : quantity > 0 ? (
            <QuantityStepper
              value={quantity}
              max={product.stockCount}
              showTrashAtOne
              onChange={(next) => updateQuantity(product.id, next)}
            />
          ) : (
            <button
              type="button"
              onClick={handleAdd}
              className="inline-flex h-8 items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-bold text-emerald-700 transition-all duration-150 hover:bg-emerald-600 hover:text-white hover:shadow-sm active:scale-95 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 dark:hover:bg-emerald-600 dark:hover:text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
