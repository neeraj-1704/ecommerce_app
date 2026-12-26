import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { useCartStore } from '../hooks/useCartStore';
import { FREE_DELIVERY_THRESHOLD, formatCurrency } from '@/utils';
import { QuantityStepper } from '@/features/products/components/QuantityStepper';
import { Button } from '@/components/ui/Button';

export function CartDrawer() {
  const navigate = useNavigate();
  const isOpen = useCartStore((s) => s.isDrawerOpen);
  const closeDrawer = useCartStore((s) => s.closeDrawer);
  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const subtotal = useCartStore((s) => s.getSubtotal());
  const discount = useCartStore((s) => s.getDiscount());
  const deliveryFee = useCartStore((s) => s.getDeliveryFee());
  const total = useCartStore((s) => s.getTotal());

  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const progressPct = Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeDrawer]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <div
        className="fixed inset-0 bg-stone-900/40 backdrop-blur-[2px] transition-opacity"
        onClick={closeDrawer}
      />

      <aside className="relative z-10 flex h-full w-full max-w-md animate-[slideInRight_0.25s_ease-out] flex-col bg-white shadow-2xl dark:bg-stone-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4 dark:border-stone-800">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">Your Basket</h2>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              {items.reduce((acc, i) => acc + i.quantity, 0)}
            </span>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart"
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free delivery meter */}
        {items.length > 0 && (
          <div className="border-b border-stone-100 bg-emerald-50/60 px-5 py-3 dark:border-stone-800 dark:bg-emerald-950/30">
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-900 dark:text-emerald-200">
              <Truck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              {remainingForFree === 0 ? (
                <span>You unlocked <strong>free delivery!</strong></span>
              ) : (
                <span>
                  Add <strong>{formatCurrency(remainingForFree)}</strong> more for free delivery
                </span>
              )}
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-emerald-200/70 dark:bg-emerald-900/70">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Items list */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-stone-100 text-stone-400 dark:bg-stone-800 dark:text-stone-500">
                <ShoppingBag className="h-8 w-8" />
              </div>
              <p className="mt-4 text-base font-bold text-stone-900 dark:text-stone-100">Your basket is empty</p>
              <p className="mt-1 max-w-xs text-sm text-stone-500 dark:text-stone-400">
                Add fresh produce, pantry staples, or daily essentials to get started.
              </p>
              <Button
                className="mt-6"
                onClick={() => {
                  closeDrawer();
                  navigate('/products');
                }}
              >
                Start Shopping
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-stone-100 dark:divide-stone-800">
              {items.map(({ product, quantity }) => (
                <li
                  key={product.id}
                  className="-mx-2 flex gap-3 rounded-xl px-2 py-3.5 transition-colors hover:bg-stone-50 dark:hover:bg-stone-800/40"
                >
                  <Link
                    to={`/products/${product.slug}`}
                    onClick={closeDrawer}
                    className="h-18 w-18 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-50 dark:border-stone-700 dark:bg-stone-800"
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/products/${product.slug}`}
                        onClick={closeDrawer}
                        className="line-clamp-1 text-sm font-semibold text-stone-900 hover:text-emerald-700 dark:text-stone-100 dark:hover:text-emerald-400"
                      >
                        {product.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(product.id)}
                        aria-label={`Remove ${product.name}`}
                        className="text-stone-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-xs text-stone-500 dark:text-stone-400">{product.unit}</p>
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <QuantityStepper
                        value={quantity}
                        max={product.stockCount}
                        showTrashAtOne
                        onChange={(next) => updateQuantity(product.id, next)}
                      />
                      <span className="text-sm font-bold text-stone-900 tabular-nums dark:text-stone-100">
                        {formatCurrency(product.price * quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer summary */}
        {items.length > 0 && (
          <div className="border-t border-stone-200 bg-stone-50/70 px-5 py-4 dark:border-stone-800 dark:bg-stone-950/60">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-stone-600 dark:text-stone-400">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatCurrency(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Promo discount</span>
                  <span className="tabular-nums">-{formatCurrency(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-stone-600 dark:text-stone-400">
                <span>Delivery</span>
                <span className="tabular-nums">
                  {deliveryFee === 0 ? 'FREE' : formatCurrency(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-stone-200 pt-2 text-base font-bold text-stone-900 dark:border-stone-800 dark:text-stone-100">
                <span>Total</span>
                <span className="tabular-nums">{formatCurrency(total)}</span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Button
                variant="outline"
                onClick={() => {
                  closeDrawer();
                  navigate('/cart');
                }}
              >
                View Cart
              </Button>
              <Button
                onClick={() => {
                  closeDrawer();
                  navigate('/checkout');
                }}
              >
                Checkout
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
