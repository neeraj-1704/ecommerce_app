import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, ShoppingBag, Tag, Trash2, Truck, X } from 'lucide-react';
import { useCartStore } from '../store/useCartStore';
import { useToast } from '../context/ToastContext';
import { FREE_DELIVERY_THRESHOLD, PROMO_CODES, formatCurrency } from '../lib/utils';
import { promoSchema, type PromoFormValues } from '../lib/validators';
import { QuantityStepper } from '../components/product/QuantityStepper';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';

export default function CartPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const items = useCartStore((s) => s.items);
  const promoCode = useCartStore((s) => s.promoCode);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);
  const applyPromo = useCartStore((s) => s.applyPromo);
  const removePromo = useCartStore((s) => s.removePromo);
  const subtotal = useCartStore((s) => s.getSubtotal());
  const discount = useCartStore((s) => s.getDiscount());
  const deliveryFee = useCartStore((s) => s.getDeliveryFee());
  const total = useCartStore((s) => s.getTotal());

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<PromoFormValues>({
    resolver: zodResolver(promoSchema),
  });

  const onApplyPromo = (values: PromoFormValues) => {
    const result = applyPromo(values.code);
    if (!result.ok) {
      setError('code', { message: result.message });
      return;
    }
    showToast({ variant: 'success', title: 'Promo applied', description: result.message });
    reset();
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <EmptyState
          icon={<ShoppingBag className="h-7 w-7" />}
          title="Your shopping cart is empty"
          description="Browse farm-fresh produce, dairy, bakery items, and everyday essentials."
          action={
            <Link to="/products">
              <Button size="lg">Explore Groceries</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-100">
            Shopping Cart
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            {items.reduce((sum, i) => sum + i.quantity, 0)} items ready for checkout
          </p>
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400"
        >
          Clear cart
        </button>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Items */}
        <div className="space-y-4 lg:col-span-8">
          <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200">
            <Truck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            {remainingForFree === 0 ? (
              <span>
                You qualify for <strong>FREE standard delivery!</strong>
              </span>
            ) : (
              <span>
                Add <strong>{formatCurrency(remainingForFree)}</strong> more to unlock free delivery.
              </span>
            )}
          </div>

          <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
            <ul className="divide-y divide-stone-100 dark:divide-stone-800">
              {items.map(({ product, quantity }) => (
                <li key={product.id} className="flex gap-4 p-4 sm:p-5">
                  <Link
                    to={`/products/${product.slug}`}
                    className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-50 dark:border-stone-700 dark:bg-stone-800"
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-stone-500 dark:text-stone-400">{product.brand}</p>
                        <Link
                          to={`/products/${product.slug}`}
                          className="text-sm font-bold text-stone-900 hover:text-emerald-700 sm:text-base dark:text-stone-100 dark:hover:text-emerald-400"
                        >
                          {product.name}
                        </Link>
                        <p className="text-xs text-stone-500 dark:text-stone-400">{product.unit}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(product.id)}
                        aria-label={`Remove ${product.name}`}
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
                      <QuantityStepper
                        value={quantity}
                        max={product.stockCount}
                        showTrashAtOne
                        onChange={(next) => updateQuantity(product.id, next)}
                      />
                      <div className="text-right">
                        <p className="text-base font-bold text-stone-900 tabular-nums dark:text-stone-100">
                          {formatCurrency(product.price * quantity)}
                        </p>
                        <p className="text-xs text-stone-400 tabular-nums dark:text-stone-500">
                          {formatCurrency(product.price)} each
                        </p>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Summary */}
        <aside className="lg:col-span-4">
          <div className="sticky top-28 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">Order Summary</h2>

            {/* Promo code */}
            <div className="mt-4">
              {promoCode ? (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 dark:border-emerald-800 dark:bg-emerald-950/50">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                    <Tag className="h-3.5 w-3.5" />
                    <span>
                      {promoCode} ({PROMO_CODES[promoCode]?.discountPercent}% off)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={removePromo}
                    aria-label="Remove promo code"
                    className="rounded p-0.5 text-emerald-700 hover:bg-emerald-100 dark:text-emerald-300 dark:hover:bg-emerald-900"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onApplyPromo)} className="space-y-1.5">
                  <div className="flex gap-2">
                    <input
                      {...register('code')}
                      placeholder="Promo code (FRESH10)"
                      className="h-9 flex-1 rounded-xl border border-stone-300 bg-white px-3 text-sm uppercase placeholder:normal-case focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100 dark:placeholder:text-stone-500"
                    />
                    <Button type="submit" size="sm" variant="secondary" className="h-9 px-3.5">
                      Apply
                    </Button>
                  </div>
                  {errors.code && (
                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{errors.code.message}</p>
                  )}
                  <p className="text-[11px] text-stone-400 dark:text-stone-500">
                    Try <strong>FRESH10</strong> ($20+) or <strong>SAVE20</strong> ($50+)
                  </p>
                </form>
              )}
            </div>

            <div className="mt-5 space-y-2.5 border-t border-stone-100 pt-4 text-sm dark:border-stone-800">
              <div className="flex justify-between text-stone-600 dark:text-stone-400">
                <span>Subtotal</span>
                <span className="font-medium tabular-nums">{formatCurrency(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Discount ({promoCode})</span>
                  <span className="font-semibold tabular-nums">-{formatCurrency(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-stone-600 dark:text-stone-400">
                <span>Standard Delivery</span>
                <span className="font-medium tabular-nums">
                  {deliveryFee === 0 ? (
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">FREE</span>
                  ) : (
                    formatCurrency(deliveryFee)
                  )}
                </span>
              </div>
              <div className="flex justify-between border-t border-stone-200 pt-3 text-base font-extrabold text-stone-900 dark:border-stone-800 dark:text-stone-100">
                <span>Total</span>
                <span className="tabular-nums">{formatCurrency(total)}</span>
              </div>
            </div>

            <Button size="lg" className="mt-5 w-full" onClick={() => navigate('/checkout')}>
              Proceed to Checkout
              <ArrowRight className="h-4 w-4" />
            </Button>

            <Link
              to="/products"
              className="mt-3 block text-center text-xs font-semibold text-stone-500 hover:text-emerald-700"
            >
              Continue shopping
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
