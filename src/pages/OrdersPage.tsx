import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Calendar, CheckCircle2, MapPin, Package, Radio, Truck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useOrders } from '../hooks/useQueries';
import type { Order } from '../types';
import { DELIVERY_SLOTS, cn, formatCurrency, formatDate } from '../lib/utils';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { LiveDeliveryMap } from '../components/orders/LiveDeliveryMap';

const STATUS_STEPS: Order['status'][] = [
  'Confirmed',
  'Packing',
  'Out for delivery',
  'Delivered',
];

export default function OrdersPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { data: orders = [], isLoading } = useOrders(user?.id);

  // Simulated live WebSocket order-status progression for real-time tracking UX
  const [liveStatuses, setLiveStatuses] = useState<Record<string, Order['status']>>({});
  const [expandedMapOrderId, setExpandedMapOrderId] = useState<string | null>(null);

  // Auto-open live map on the most recent order so tracking is visible immediately
  useEffect(() => {
    if (orders.length > 0 && expandedMapOrderId === null) {
      setExpandedMapOrderId(orders[0]!.id);
    }
  }, [orders, expandedMapOrderId]);

  useEffect(() => {
    if (orders.length === 0) return;

    const timer = window.setInterval(() => {
      setLiveStatuses((prev) => {
        const next = { ...prev };
        let changed = false;

        for (const order of orders) {
          const current = prev[order.id] ?? order.status;
          const idx = STATUS_STEPS.indexOf(current);
          if (idx >= 0 && idx < STATUS_STEPS.length - 1) {
            const nextStatus = STATUS_STEPS[idx + 1]!;
            next[order.id] = nextStatus;
            changed = true;
            showToast({
              variant: nextStatus === 'Delivered' ? 'success' : 'info',
              title: `Live update • ${order.id}`,
              description: `Order status changed to "${nextStatus}".`,
            });
            break; // advance one order per tick for a natural feed
          }
        }

        return changed ? next : prev;
      });
    }, 8000);

    return () => window.clearInterval(timer);
  }, [orders, showToast]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-100">
              {t('orders.title')}
            </h1>
            {orders.length > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:ring-emerald-800">
                <Radio className="h-3 w-3 animate-pulse" />
                {t('orders.liveActive')}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            {t('orders.subtitle')}
          </p>
        </div>
        <Link to="/products">
          <Button variant="outline">Shop Again</Button>
        </Link>
      </div>

      <div className="mt-6 space-y-4">
        {isLoading ? (
          Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full rounded-2xl" />
          ))
        ) : orders.length === 0 ? (
          <EmptyState
            icon={<Package className="h-7 w-7" />}
            title="No orders yet"
            description="Once you place your first grocery order, you'll be able to track it live here."
            action={
              <Link to="/products">
                <Button>Start Shopping</Button>
              </Link>
            }
          />
        ) : (
          orders.map((order) => {
            const currentStatus = liveStatuses[order.id] ?? order.status;
            const currentIdx = Math.max(0, STATUS_STEPS.indexOf(currentStatus));
            const slotLabel =
              DELIVERY_SLOTS.find((s) => s.id === order.deliverySlot)?.label ?? order.deliverySlot;

            return (
              <article
                key={order.id}
                className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 bg-stone-50/80 px-5 py-3.5 dark:border-stone-800 dark:bg-stone-950/60">
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                    <div>
                      <p className="text-[11px] font-semibold uppercase text-stone-400 dark:text-stone-500">
                        Order ID
                      </p>
                      <p className="font-mono text-sm font-bold text-stone-900 dark:text-stone-100">
                        {order.id}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase text-stone-400 dark:text-stone-500">
                        Placed
                      </p>
                      <p className="flex items-center gap-1 text-xs font-medium text-stone-700 dark:text-stone-300">
                        <Calendar className="h-3.5 w-3.5 text-stone-400" />
                        {formatDate(order.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Button
                      size="sm"
                      variant={expandedMapOrderId === order.id ? 'secondary' : 'outline'}
                      onClick={() =>
                        setExpandedMapOrderId((prev) => (prev === order.id ? null : order.id))
                      }
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      {expandedMapOrderId === order.id ? 'Hide Map' : 'Track on Map'}
                    </Button>
                    <Badge tone={currentStatus === 'Delivered' ? 'emerald' : 'sky'}>
                      {currentStatus}
                    </Badge>
                    <span className="text-base font-extrabold text-stone-900 tabular-nums dark:text-stone-100">
                      {formatCurrency(order.total)}
                    </span>
                  </div>
                </div>

                {/* Interactive Live Delivery Map */}
                {expandedMapOrderId === order.id && (
                  <LiveDeliveryMap
                    orderId={order.id}
                    status={currentStatus}
                    customerAddress={`${order.address.street}, ${order.address.city}`}
                  />
                )}

                {/* Real-time progress timeline */}
                <div className="border-b border-stone-100 px-5 py-4 dark:border-stone-800">
                  <div className="grid grid-cols-4 gap-2">
                    {STATUS_STEPS.map((step, idx) => {
                      const done = idx <= currentIdx;
                      const active = idx === currentIdx && currentStatus !== 'Delivered';
                      return (
                        <div key={step} className="flex flex-col items-center text-center">
                          <div
                            className={cn(
                              'flex h-7 w-7 items-center justify-center rounded-full border-2 transition-colors',
                              done
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-stone-300 bg-white text-stone-400 dark:border-stone-700 dark:bg-stone-900',
                              active && 'ring-4 ring-emerald-200 dark:ring-emerald-900/70'
                            )}
                          >
                            {step === 'Out for delivery' ? (
                              <Truck className="h-3.5 w-3.5" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            )}
                          </div>
                          <span
                            className={cn(
                              'mt-1.5 text-[11px] font-semibold',
                              done
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-stone-400 dark:text-stone-500'
                            )}
                          >
                            {step}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-4 p-5 sm:grid-cols-12">
                  <div className="sm:col-span-7">
                    <div className="flex flex-wrap gap-2.5">
                      {order.items.map(({ product, quantity }) => (
                        <div
                          key={product.id}
                          className="flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 pr-3 dark:border-stone-700 dark:bg-stone-800"
                        >
                          <img
                            src={product.image}
                            alt={product.name}
                            className="h-11 w-11 rounded-l-xl object-cover"
                          />
                          <div className="py-1">
                            <p className="max-w-36 truncate text-xs font-semibold text-stone-800 dark:text-stone-100">
                              {product.name}
                            </p>
                            <p className="text-[11px] text-stone-500 dark:text-stone-400">
                              ×{quantity}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-stone-600 sm:col-span-5 sm:border-l sm:border-stone-100 sm:pl-5 dark:text-stone-400 dark:sm:border-stone-800">
                    <p className="flex items-start gap-1.5">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>
                        <strong className="text-stone-900 dark:text-stone-100">
                          {order.address.fullName}
                        </strong>{' '}
                        — {order.address.street}
                        {order.address.apartment ? `, ${order.address.apartment}` : ''},{' '}
                        {order.address.city} {order.address.postalCode}
                      </span>
                    </p>
                    <p className="pl-5 text-stone-500 dark:text-stone-400">
                      Slot: <strong className="text-stone-700 dark:text-stone-200">{slotLabel}</strong>
                    </p>
                    <p className="pl-5 uppercase text-stone-500 dark:text-stone-400">
                      Payment:{' '}
                      <strong className="text-stone-700 dark:text-stone-200">
                        {order.paymentMethod}
                      </strong>
                    </p>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
