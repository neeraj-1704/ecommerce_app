import { Link } from 'react-router-dom';
import { Calendar, MapPin, Package } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useOrders } from '../hooks/useQueries';
import { DELIVERY_SLOTS, formatCurrency, formatDate } from '../lib/utils';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';

export default function OrdersPage() {
  const { user } = useAuth();
  const { data: orders = [], isLoading } = useOrders(user?.id);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-100">
            My Orders
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            Track your recent grocery deliveries and order history.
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
            description="Once you place your first grocery order, you'll be able to track it here."
            action={
              <Link to="/products">
                <Button>Start Shopping</Button>
              </Link>
            }
          />
        ) : (
          orders.map((order) => {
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
                      <p className="text-[11px] font-semibold uppercase text-stone-400 dark:text-stone-500">Order ID</p>
                      <p className="font-mono text-sm font-bold text-stone-900 dark:text-stone-100">{order.id}</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase text-stone-400 dark:text-stone-500">Placed</p>
                      <p className="flex items-center gap-1 text-xs font-medium text-stone-700 dark:text-stone-300">
                        <Calendar className="h-3.5 w-3.5 text-stone-400" />
                        {formatDate(order.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone="emerald">{order.status}</Badge>
                    <span className="text-base font-extrabold text-stone-900 tabular-nums dark:text-stone-100">
                      {formatCurrency(order.total)}
                    </span>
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
                            <p className="text-[11px] text-stone-500 dark:text-stone-400">×{quantity}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-stone-600 sm:col-span-5 sm:border-l sm:border-stone-100 sm:pl-5 dark:text-stone-400 dark:sm:border-stone-800">
                    <p className="flex items-start gap-1.5">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>
                        <strong className="text-stone-900 dark:text-stone-100">{order.address.fullName}</strong> —{' '}
                        {order.address.street}
                        {order.address.apartment ? `, ${order.address.apartment}` : ''},{' '}
                        {order.address.city} {order.address.postalCode}
                      </span>
                    </p>
                    <p className="pl-5 text-stone-500 dark:text-stone-400">
                      Slot: <strong className="text-stone-700 dark:text-stone-200">{slotLabel}</strong>
                    </p>
                    <p className="pl-5 uppercase text-stone-500 dark:text-stone-400">
                      Payment: <strong className="text-stone-700 dark:text-stone-200">{order.paymentMethod}</strong>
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
