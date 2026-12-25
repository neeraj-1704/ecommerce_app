import { Link } from 'react-router-dom';
import { Heart, ShoppingBag } from 'lucide-react';
import { useWishlistStore } from '../store/useWishlistStore';
import { useProducts } from '../hooks/useQueries';
import { ProductCard } from '../components/product/ProductCard';
import { EmptyState } from '../components/ui/EmptyState';
import { ProductCardSkeleton } from '../components/ui/Skeleton';
import { Button } from '../components/ui/Button';

export default function WishlistPage() {
  const wishlistIds = useWishlistStore((s) => s.productIds);
  const { data: products = [], isLoading } = useProducts();

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-100">
            Saved Wishlist
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            {savedProducts.length} saved item{savedProducts.length === 1 ? '' : 's'} for later
          </p>
        </div>
        <Link to="/products">
          <Button variant="outline">
            <ShoppingBag className="h-4 w-4" />
            Browse Catalog
          </Button>
        </Link>
      </div>

      <div className="mt-6">
        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : savedProducts.length === 0 ? (
          <EmptyState
            icon={<Heart className="h-7 w-7" />}
            title="Your wishlist is empty"
            description="Tap the heart icon on any grocery item to save it here for quick reordering."
            action={
              <Link to="/products">
                <Button size="lg">Explore Groceries</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {savedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
