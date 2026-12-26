import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Banknote, CheckCircle2, Clock, CreditCard, MapPin, Smartphone } from 'lucide-react';
import { useCartStore } from '../store/useCartStore';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCreateOrder } from '../hooks/useQueries';
import { checkoutSchema, type CheckoutFormValues } from '../lib/validators';
import { DELIVERY_SLOTS, cn, formatCurrency } from '../lib/utils';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { TestPaymentModal } from '../components/checkout/TestPaymentModal';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const createOrder = useCreateOrder();
  const [pendingOrderValues, setPendingOrderValues] = useState<CheckoutFormValues | null>(null);

  const items = useCartStore((s) => s.items);
  const promoCode = useCartStore((s) => s.promoCode);
  const subtotal = useCartStore((s) => s.getSubtotal());
  const discount = useCartStore((s) => s.getDiscount());
  const baseDeliveryFee = useCartStore((s) => s.getDeliveryFee());
  const clearCart = useCartStore((s) => s.clearCart);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: user?.name ?? '',
      phone: user?.phone ?? '',
      street: '',
      apartment: '',
      city: '',
      postalCode: '',
      deliverySlot: 'today-evening',
      paymentMethod: 'card',
      upiId: '',
      notes: '',
    },
  });

  const selectedSlot = watch('deliverySlot');
  const selectedPayment = watch('paymentMethod');

  const slotExtra = DELIVERY_SLOTS.find((s) => s.id === selectedSlot)?.extraFee ?? 0;
  const deliveryFee = baseDeliveryFee + slotExtra;
  const total = Math.max(0, Number((subtotal - discount + deliveryFee).toFixed(2)));

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-stone-900">Your basket is empty</h1>
        <p className="mt-2 text-sm text-stone-500">Add a few groceries before checking out.</p>
        <Link to="/products" className="mt-6 inline-block">
          <Button>Browse Catalog</Button>
        </Link>
      </div>
    );
  }

  const finalizeOrder = async (values: CheckoutFormValues) => {
    if (!user) return;
    try {
      const order = await createOrder.mutateAsync({
        userId: user.id,
        items,
        address: {
          fullName: values.fullName,
          phone: values.phone,
          street: values.street,
          apartment: values.apartment,
          city: values.city,
          postalCode: values.postalCode,
        },
        deliverySlot: values.deliverySlot,
        paymentMethod: values.paymentMethod,
        subtotal,
        discount,
        deliveryFee,
        total,
        promoCode: promoCode ?? undefined,
      });

      setPendingOrderValues(null);
      clearCart();
      showToast({
        variant: 'success',
        title: `Order ${order.id} placed!`,
        description: 'We are packing your fresh essentials now.',
      });
      navigate('/orders', { replace: true });
    } catch {
      showToast({
        variant: 'error',
        title: 'Could not place order',
        description: 'Please try again in a moment.',
      });
    }
  };

  const onSubmit = async (values: CheckoutFormValues) => {
    if (values.paymentMethod === 'cod') {
      await finalizeOrder(values);
      return;
    }
    setPendingOrderValues(values);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-100">Checkout</h1>
      <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">Complete your delivery details and confirm your order.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 grid gap-8 lg:grid-cols-12" noValidate>
        <div className="space-y-6 lg:col-span-8">
          {/* Address */}
          <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 dark:border-stone-800 dark:bg-stone-900">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">Delivery Address</h2>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Input
                label="Recipient full name"
                error={errors.fullName?.message}
                {...register('fullName')}
              />
              <Input
                label="Phone number"
                placeholder="+1 555 234 5678"
                error={errors.phone?.message}
                {...register('phone')}
              />
              <div className="sm:col-span-2">
                <Input
                  label="Street address"
                  placeholder="742 Evergreen Terrace"
                  error={errors.street?.message}
                  {...register('street')}
                />
              </div>
              <Input
                label="Apt / Suite (optional)"
                placeholder="Apt 4B"
                {...register('apartment')}
              />
              <div className="grid grid-cols-2 gap-3">
                <Input label="City" error={errors.city?.message} {...register('city')} />
                <Input
                  label="Postal code"
                  error={errors.postalCode?.message}
                  {...register('postalCode')}
                />
              </div>
            </div>
          </section>

          {/* Delivery Slot */}
          <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 dark:border-stone-800 dark:bg-stone-900">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">Delivery Slot</h2>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {DELIVERY_SLOTS.map((slot) => {
                const active = selectedSlot === slot.id;
                return (
                  <label
                    key={slot.id}
                    className={cn(
                      'flex cursor-pointer items-center justify-between rounded-xl border p-3.5 transition-colors',
                      active
                        ? 'border-emerald-600 bg-emerald-50/70 shadow-sm dark:border-emerald-500 dark:bg-emerald-950/50'
                        : 'border-stone-200 transition-all duration-150 hover:border-emerald-300 hover:bg-stone-50 hover:shadow-sm dark:border-stone-700 dark:hover:border-emerald-700 dark:hover:bg-stone-800'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        value={slot.id}
                        className="h-4 w-4 text-emerald-600 focus:ring-emerald-500"
                        {...register('deliverySlot')}
                      />
                      <div>
                        <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">{slot.label}</p>
                        <p className="text-xs text-stone-500 dark:text-stone-400">{slot.note}</p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      {slot.extraFee > 0 ? `+${formatCurrency(slot.extraFee)}` : 'Free'}
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Payment */}
          <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 dark:border-stone-800 dark:bg-stone-900">
            <div className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">Payment Method</h2>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {[
                { id: 'card', label: 'Card', icon: CreditCard, desc: 'Debit or Credit' },
                { id: 'upi', label: 'UPI', icon: Smartphone, desc: 'Instant app pay' },
                { id: 'cod', label: 'Cash on Delivery', icon: Banknote, desc: 'Pay at doorstep' },
              ].map(({ id, label, icon: Icon, desc }) => {
                const active = selectedPayment === id;
                return (
                  <label
                    key={id}
                    className={cn(
                      'flex cursor-pointer flex-col gap-1 rounded-xl border p-3.5 transition-colors',
                      active
                        ? 'border-emerald-600 bg-emerald-50/70 shadow-sm dark:border-emerald-500 dark:bg-emerald-950/50'
                        : 'border-stone-200 transition-all duration-150 hover:border-emerald-300 hover:bg-stone-50 hover:shadow-sm dark:border-stone-700 dark:hover:border-emerald-700 dark:hover:bg-stone-800'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <Icon className={cn('h-5 w-5', active ? 'text-emerald-700 dark:text-emerald-400' : 'text-stone-400')} />
                      <input
                        type="radio"
                        value={id}
                        className="h-4 w-4 text-emerald-600 focus:ring-emerald-500"
                        {...register('paymentMethod')}
                      />
                    </div>
                    <p className="mt-1 text-sm font-semibold text-stone-900 dark:text-stone-100">{label}</p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">{desc}</p>
                  </label>
                );
              })}
            </div>

            {selectedPayment === 'upi' && (
              <div className="mt-4 max-w-sm">
                <Input
                  label="UPI ID"
                  placeholder="name@okbank"
                  error={errors.upiId?.message}
                  {...register('upiId')}
                />
              </div>
            )}

            <div className="mt-4">
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Delivery notes (optional)
              </label>
              <textarea
                rows={2}
                placeholder="Leave at the front porch, ring bell once..."
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100 dark:placeholder:text-stone-500"
                {...register('notes')}
              />
            </div>
          </section>
        </div>

        {/* Summary Sidebar */}
        <aside className="lg:col-span-4">
          <div className="sticky top-28 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">Order Summary</h2>

            <ul className="mt-4 max-h-64 divide-y divide-stone-100 overflow-y-auto pr-1 dark:divide-stone-800">
              {items.map(({ product, quantity }) => (
                <li key={product.id} className="flex items-center gap-3 py-2.5">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="h-12 w-12 shrink-0 rounded-lg border border-stone-200 object-cover dark:border-stone-700"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-stone-900 dark:text-stone-100">{product.name}</p>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">Qty {quantity}</p>
                  </div>
                  <span className="text-xs font-bold text-stone-900 tabular-nums dark:text-stone-100">
                    {formatCurrency(product.price * quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-4 space-y-2 border-t border-stone-100 pt-4 text-sm dark:border-stone-800">
              <div className="flex justify-between text-stone-600 dark:text-stone-400">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatCurrency(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Promo ({promoCode})</span>
                  <span className="tabular-nums">-{formatCurrency(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-stone-600 dark:text-stone-400">
                <span>Delivery</span>
                <span className="tabular-nums">
                  {deliveryFee === 0 ? 'FREE' : formatCurrency(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-stone-200 pt-3 text-base font-extrabold text-stone-900 dark:border-stone-800 dark:text-stone-100">
                <span>Total to Pay</span>
                <span className="tabular-nums">{formatCurrency(total)}</span>
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              className="mt-5 w-full"
              isLoading={createOrder.isPending}
            >
              <CheckCircle2 className="h-4 w-4" />
              Place Order • {formatCurrency(total)}
            </Button>

            <p className="mt-3 text-center text-[11px] text-stone-400">
              Test-mode checkout — no real payment is processed.
            </p>
          </div>
        </aside>
      </form>

      <TestPaymentModal
        open={Boolean(pendingOrderValues)}
        amount={total}
        method={pendingOrderValues?.paymentMethod === 'upi' ? 'upi' : 'card'}
        initialUpiId={pendingOrderValues?.upiId}
        onCancel={() => setPendingOrderValues(null)}
        onSuccess={async () => {
          if (pendingOrderValues) {
            await finalizeOrder(pendingOrderValues);
          }
        }}
      />
    </div>
  );
}
