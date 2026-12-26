import { useMemo, useState } from 'react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
} from '@tanstack/react-table';
import { ArrowUpDown, Leaf, Pencil, Trash2 } from 'lucide-react';
import type { Category, Product } from '@/types';
import { formatCurrency } from '@/utils';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

interface ProductsDataTableProps {
  products: Product[];
  categories: Category[];
  isSuperAdmin: boolean;
  confirmDeleteId: string | null;
  isDeleting: boolean;
  onEdit: (product: Product) => void;
  onRequestDelete: (productId: string | null) => void;
  onConfirmDelete: (product: Product) => void;
}

const columnHelper = createColumnHelper<Product>();

/**
 * Sortable Admin Products data table built with @tanstack/react-table.
 */
export function ProductsDataTable({
  products,
  categories,
  isSuperAdmin,
  confirmDeleteId,
  isDeleting,
  onEdit,
  onRequestDelete,
  onConfirmDelete,
}: ProductsDataTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const columns = useMemo(
    () => [
      columnHelper.accessor('name', {
        header: 'Product',
        cell: (info) => {
          const product = info.row.original;
          return (
            <div className="flex items-center gap-3">
              <img
                src={product.image}
                alt={product.name}
                loading="lazy"
                className="h-11 w-11 shrink-0 rounded-lg border border-stone-200 object-cover dark:border-stone-700"
              />
              <div>
                <p className="font-semibold text-stone-900 dark:text-stone-100">{product.name}</p>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {product.brand} • {product.unit}
                </p>
              </div>
            </div>
          );
        },
      }),
      columnHelper.accessor('category', {
        header: 'Category',
        cell: (info) => (
          <span className="text-xs font-medium text-stone-600 dark:text-stone-300">
            {categoryMap.get(info.getValue()) ?? info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('price', {
        header: 'Price',
        cell: (info) => {
          const product = info.row.original;
          return (
            <div className="tabular-nums">
              <span className="font-bold text-stone-900 dark:text-stone-100">
                {formatCurrency(product.price)}
              </span>
              {product.originalPrice && (
                <span className="ml-1.5 text-xs text-stone-400 line-through">
                  {formatCurrency(product.originalPrice)}
                </span>
              )}
            </div>
          );
        },
      }),
      columnHelper.accessor('stockCount', {
        header: 'Stock',
        cell: (info) => (
          <span className="font-medium text-stone-700 tabular-nums dark:text-stone-300">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.display({
        id: 'status',
        header: 'Status',
        cell: (info) => {
          const product = info.row.original;
          return (
            <div className="flex flex-wrap gap-1.5">
              <Badge tone={product.inStock ? 'emerald' : 'rose'}>
                {product.inStock ? 'In stock' : 'Out of stock'}
              </Badge>
              {product.isOrganic && (
                <Badge tone="stone">
                  <Leaf className="mr-1 h-3 w-3" />
                  Organic
                </Badge>
              )}
            </div>
          );
        },
      }),
      columnHelper.display({
        id: 'actions',
        header: () => <span className="block text-right">Actions</span>,
        cell: (info) => {
          const product = info.row.original;
          return (
            <div className="text-right">
              {confirmDeleteId === product.id ? (
                <div className="inline-flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="danger"
                    isLoading={isDeleting}
                    onClick={() => onConfirmDelete(product)}
                  >
                    {isSuperAdmin ? 'Delete' : 'Request Delete'}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => onRequestDelete(null)}>
                    Cancel
                  </Button>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onEdit(product)}
                    aria-label={`Edit ${product.name}`}
                    className="rounded-lg p-2 text-stone-500 hover:bg-emerald-50 hover:text-emerald-700 dark:text-stone-400 dark:hover:bg-emerald-950/60 dark:hover:text-emerald-400"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRequestDelete(product.id)}
                    aria-label={`Delete ${product.name}`}
                    className="rounded-lg p-2 text-stone-500 hover:bg-rose-50 hover:text-rose-600 dark:text-stone-400 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          );
        },
      }),
    ],
    [categoryMap, confirmDeleteId, isDeleting, isSuperAdmin, onConfirmDelete, onEdit, onRequestDelete]
  );

  const table = useReactTable({
    data: products,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] text-left text-sm">
        <thead className="border-b border-stone-200 bg-stone-50 text-xs font-semibold uppercase text-stone-500 dark:border-stone-800 dark:bg-stone-950/60 dark:text-stone-400">
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                const canSort = header.column.getCanSort();
                return (
                  <th key={header.id} className="px-4 py-3">
                    {header.isPlaceholder ? null : canSort ? (
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className="inline-flex items-center gap-1 transition-colors hover:text-stone-900 dark:hover:text-stone-100"
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        <ArrowUpDown className="h-3.5 w-3.5 opacity-60" />
                      </button>
                    ) : (
                      flexRender(header.column.columnDef.header, header.getContext())
                    )}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
          {table.getRowModel().rows.map((row) => (
            <tr
              key={row.id}
              className="transition-colors hover:bg-stone-50/70 dark:hover:bg-stone-800/40"
            >
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className="px-4 py-3">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
