import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Category, Product } from '../../types';
import { formatCurrency } from '../../lib/utils';

interface AdminAnalyticsProps {
  products: Product[];
  categories: Category[];
}

const PIE_COLORS = ['#059669', '#a8a29e'];

export function AdminAnalytics({ products, categories }: AdminAnalyticsProps) {
  const categoryStats = useMemo(() => {
    const map = new Map<string, { name: string; count: number; inventoryValue: number }>();

    for (const cat of categories) {
      map.set(cat.id, {
        name: cat.name.split(' ')[0] ?? cat.name,
        count: 0,
        inventoryValue: 0,
      });
    }

    for (const p of products) {
      const existing = map.get(p.category);
      if (existing) {
        existing.count += 1;
        existing.inventoryValue += p.price * p.stockCount;
      }
    }

    return Array.from(map.values()).map((item) => ({
      ...item,
      inventoryValue: Math.round(item.inventoryValue),
    }));
  }, [products, categories]);

  const organicMix = useMemo(() => {
    const organic = products.filter((p) => p.isOrganic).length;
    return [
      { name: 'Organic', value: organic },
      { name: 'Standard', value: products.length - organic },
    ];
  }, [products]);

  const totalInventoryValue = useMemo(
    () => products.reduce((sum, p) => sum + p.price * p.stockCount, 0),
    [products]
  );

  const avgPrice = useMemo(
    () => (products.length ? products.reduce((sum, p) => sum + p.price, 0) / products.length : 0),
    [products]
  );

  return (
    <div className="mt-5 space-y-5">
      {/* KPI highlight strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
            Total Inventory Value
          </p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-700 tabular-nums dark:text-emerald-400">
            {formatCurrency(totalInventoryValue)}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
            Average Item Price
          </p>
          <p className="mt-1 text-2xl font-extrabold text-stone-900 tabular-nums dark:text-stone-100">
            {formatCurrency(avgPrice)}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
            Organic Catalog Share
          </p>
          <p className="mt-1 text-2xl font-extrabold text-stone-900 tabular-nums dark:text-stone-100">
            {products.length ? Math.round((organicMix[0]!.value / products.length) * 100) : 0}%
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Products by Category Bar Chart */}
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm lg:col-span-7 dark:border-stone-800 dark:bg-stone-900">
          <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
            Products by Category
          </h3>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Active SKU distribution across all store aisles
          </p>
          <div className="mt-4 h-68 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryStats} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" opacity={0.45} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#78716c' }} />
                <YAxis tick={{ fontSize: 11, fill: '#78716c' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #d6d3d1',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Products" fill="#059669" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Organic vs Standard Donut Chart */}
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm lg:col-span-5 dark:border-stone-800 dark:bg-stone-900">
          <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
            Organic vs Standard Mix
          </h3>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Share of USDA / certified organic items
          </p>
          <div className="mt-4 h-68 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={organicMix}
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={90}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {organicMix.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Inventory Value by Category */}
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm lg:col-span-12 dark:border-stone-800 dark:bg-stone-900">
          <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
            Inventory Value by Category ($)
          </h3>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Price × Stock count across each category
          </p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryStats} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" opacity={0.45} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#78716c' }} />
                <YAxis tick={{ fontSize: 11, fill: '#78716c' }} />
                <Tooltip
                  formatter={(value) => [formatCurrency(Number(value)), 'Inventory Value']}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #d6d3d1',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="inventoryValue"
                  name="Inventory Value"
                  fill="#0d9488"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
