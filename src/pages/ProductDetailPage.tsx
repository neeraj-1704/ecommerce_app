import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Heart,
  Leaf,
  ShoppingCart,
  Star,
  Truck,
} from 'lucide-react';
import { useProduct, useRelatedProducts } from '../hooks/useQueries';
import { useCartStore } from '../store/useCartStore';
import { useWishlistStore } from '../store/useWishlistStore';
import { useToast } from '../context/ToastContext';
import { cn, formatCurrency, getDiscountPercent } from '../lib/utils';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Skeleton } from '../components/ui/Skeleton';
import { QuantityStepper } from '../components/product/QuantityStepper';
import { ProductCard } from '../components/product/ProductCard';
import { ProductReviews } from '../components/product/ProductReviews';

export default function ProductDetailPage() {
  const { productId } = useParams<{ productId: string }>();
  const { data: product, isLoading, isError } = useProduct(productId);
  const { data: related = [] } = useRelatedProducts(product);

  const quantity = useCartStore((s) =>
    product ? s.items.find((i) => i.product.id === product.id)?.quantity ?? 0 : 0
  );
  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const openDrawer = useCartStore((s) => s.openDrawer);

  const isWishlisted = useWishlistStore((s) =>
    product ? s.productIds.includes(product.id) : false
  );
  const toggleWishlist = useWishlistStore((s) => s.toggle);
  const { showToast } = useToast();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-2">
          <Skeleton className="aspect-square w-full rounded-3xl" />
          <div className="space-y-4">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-12 w-56" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-stone-900">Product not found</h1>
        <p className="mt-2 text-sm text-stone-500">
          This item may have been removed or the link might be incorrect.
        </p>
        <Link to="/products" className="mt-6 inline-block">
          <Button>Back to Catalog</Button>
        </Link>
      </div>
    );
  }

  const discount = getDiscountPercent(product.price, product.originalPrice);

  const handleAdd = () => {
    addItem(product, 1);
    showToast({
      variant: 'success',
      title: 'Added to basket',
      description: `${product.name} (${product.unit})`,
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-emerald-700 dark:text-stone-400 dark:hover:text-emerald-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to products
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Image */}
        <div className="lg:col-span-6">
          <div className="relative overflow-hidden rounded-3xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
            <img
              src={product.image}
              alt={product.name}
              className="aspect-[4/3] w-full object-cover"
            />
            <div className="absolute left-4 top-4 flex flex-wrap gap-2">
              {discount && <Badge tone="rose">Save {discount}%</Badge>}
              {product.isOrganic && (
                <Badge tone="emerald">
                  <Leaf className="mr-1 h-3 w-3" />
                  Organic
                </Badge>
              )}
              {product.badge && <Badge tone="amber">{product.badge}</Badge>}
            </div>
          </div>
        </div>

        {/* Details */}
        <div className="lg:col-span-6">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            {product.brand}
          </p>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-100">
            {product.name}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              {product.rating.toFixed(1)}
              <span className="font-normal text-stone-500 dark:text-stone-400">({product.reviewCount} reviews)</span>
            </span>
            <span className="text-stone-300 dark:text-stone-700">•</span>
            <span className="font-medium text-stone-600 dark:text-stone-300">{product.unit}</span>
            <span className="text-stone-300 dark:text-stone-700">•</span>
            <span
              className={cn(
                'font-semibold',
                product.inStock ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
              )}
            >
              {product.inStock ? `In stock (${product.stockCount} left)` : 'Out of stock'}
            </span>
          </div>

          <div className="mt-6 flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-stone-900 tabular-nums dark:text-stone-100">
              {formatCurrency(product.price)}
            </span>
            {product.originalPrice && (
              <span className="text-lg text-stone-400 line-through tabular-nums dark:text-stone-500">
                {formatCurrency(product.originalPrice)}
              </span>
            )}
          </div>

          <p className="mt-4 leading-relaxed text-stone-600 dark:text-stone-300">{product.description}</p>

          {/* Actions */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {!product.inStock ? (
              <Button disabled size="lg">
                Currently Unavailable
              </Button>
            ) : quantity > 0 ? (
              <>
                <QuantityStepper
                  value={quantity}
                  max={product.stockCount}
                  size="md"
                  showTrashAtOne
                  onChange={(next) => updateQuantity(product.id, next)}
                />
                <Button size="lg" variant="secondary" onClick={openDrawer}>
                  View Basket
                </Button>
              </>
            ) : (
              <Button size="lg" onClick={handleAdd}>
                <ShoppingCart className="h-4 w-4" />
                Add to Cart
              </Button>
            )}

            <Button
              size="lg"
              variant="outline"
              onClick={() => toggleWishlist(product.id)}
              aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            >
              <Heart className={cn('h-4 w-4', isWishlisted && 'fill-rose-500 text-rose-500')} />
              {isWishlisted ? 'Saved' : 'Save'}
            </Button>
          </div>

          {/* Delivery note */}
          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-emerald-200/70 bg-emerald-50/60 p-4 text-sm text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200">
            <Truck className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              Order within <strong>2 hours</strong> for same-day or 30-minute express delivery.
            </span>
          </div>

          {/* Highlights */}
          <div className="mt-6">
            <h2 className="text-sm font-bold text-stone-900 dark:text-stone-100">Highlights</h2>
            <ul className="mt-2.5 space-y-2">
              {product.highlights.map((item) => (
                <li key={item} className="flex items-center gap-2 text-sm text-stone-600 dark:text-stone-300">
                  <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Nutrition info */}
          {product.nutrition && (
            <div className="mt-6">
              <h2 className="text-sm font-bold text-stone-900 dark:text-stone-100">Nutrition Snapshot (per serving)</h2>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {Object.entries(product.nutrition).map(([key, val]) => (
                  <div
                    key={key}
                    className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-center dark:border-stone-800 dark:bg-stone-900"
                  >
                    <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">{key}</p>
                    <p className="mt-0.5 text-sm font-bold text-stone-900 dark:text-stone-100">{val}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Customer reviews */}
      <ProductReviews
        productId={product.id}
        baseRating={product.rating}
        baseReviewCount={product.reviewCount}
      />

      {/* Related products */}
      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100">You Might Also Like</h2>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
