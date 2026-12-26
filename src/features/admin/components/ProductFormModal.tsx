import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
import { productSchema, type ProductFormValues } from '@/lib/validators';
import type { Category, Product } from '@/types';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ImageUploadField } from '@/components/ui/ImageUploadField';

interface ProductFormModalProps {
  open: boolean;
  editing: Product | null;
  categories: Category[];
  isSuperAdmin: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmitValues: (values: ProductFormValues) => Promise<void>;
}

const DEFAULT_VALUES: ProductFormValues = {
  name: '',
  brand: '',
  category: 'fruits-veg',
  price: 4.99,
  originalPrice: '',
  unit: '500 g',
  image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80',
  stockCount: 25,
  description: '',
  isOrganic: false,
  isFeatured: false,
};

export function ProductFormModal({
  open,
  editing,
  categories,
  isSuperAdmin,
  isSubmitting,
  onClose,
  onSubmitValues,
}: ProductFormModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: DEFAULT_VALUES,
  });

  useEffect(() => {
    if (!open) return;
    if (editing) {
      reset({
        name: editing.name,
        brand: editing.brand,
        category: editing.category,
        price: editing.price,
        originalPrice: editing.originalPrice ?? '',
        unit: editing.unit,
        image: editing.image,
        stockCount: editing.stockCount,
        description: editing.description,
        isOrganic: Boolean(editing.isOrganic),
        isFeatured: Boolean(editing.isFeatured),
      });
    } else {
      reset(DEFAULT_VALUES);
    }
  }, [open, editing, reset]);

  const watchedImage = watch('image');

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editing ? 'Edit product' : 'Add product'}
    >
      <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative z-10 max-h-[90vh] w-full max-w-xl animate-[fadeInUp_0.2s_ease-out] overflow-y-auto rounded-3xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-stone-700 dark:bg-stone-900">
        <div className="flex items-center justify-between border-b border-stone-100 pb-4 dark:border-stone-800">
          <div>
            <h2 className="text-lg font-extrabold text-stone-900 dark:text-stone-100">
              {editing ? 'Edit Product' : 'Add New Product'}
            </h2>
            {!isSuperAdmin && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Submits a pending request for Super Admin approval.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmitValues)} className="mt-5 space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Product name" error={errors.name?.message} {...register('name')} />
            <Input label="Brand" error={errors.brand?.message} {...register('brand')} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Category
              </label>
              <select
                className="h-10 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm text-stone-900 focus:border-emerald-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                {...register('category')}
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <Input label="Unit (e.g. 500 g)" error={errors.unit?.message} {...register('unit')} />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Price ($)"
              type="number"
              step="0.01"
              error={errors.price?.message}
              {...register('price')}
            />
            <Input
              label="Original price ($)"
              type="number"
              step="0.01"
              placeholder="Optional"
              error={errors.originalPrice?.message}
              {...register('originalPrice')}
            />
            <Input
              label="Stock count"
              type="number"
              error={errors.stockCount?.message}
              {...register('stockCount')}
            />
          </div>

          <ImageUploadField
            value={watchedImage ?? ''}
            onChange={(next) => setValue('image', next, { shouldValidate: true })}
            error={errors.image?.message}
          />

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
              Description
            </label>
            <textarea
              rows={3}
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
              {...register('description')}
            />
            {errors.description && (
              <p className="text-xs font-medium text-rose-600">{errors.description.message}</p>
            )}
          </div>

          <div className="flex flex-wrap gap-5 pt-1">
            <label className="flex items-center gap-2 text-sm font-medium text-stone-700 dark:text-stone-300">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-stone-300 text-emerald-600"
                {...register('isOrganic')}
              />
              Mark as Organic
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-stone-700 dark:text-stone-300">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-stone-300 text-emerald-600"
                {...register('isFeatured')}
              />
              Feature on Home page
            </label>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-stone-100 pt-4 dark:border-stone-800">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              {isSuperAdmin
                ? editing
                  ? 'Save Changes'
                  : 'Create Product'
                : 'Submit for Approval'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
