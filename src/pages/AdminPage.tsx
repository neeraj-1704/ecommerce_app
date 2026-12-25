import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertTriangle,
  Boxes,
  Check,
  ClipboardCheck,
  Leaf,
  PackageCheck,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  useApproveChangeRequest,
  useApproveUser,
  useCategories,
  useChangeRequests,
  useCreateProduct,
  useDeleteProduct,
  useProducts,
  useRejectChangeRequest,
  useRejectUser,
  useSubmitChangeRequest,
  useUpdateProduct,
  useUsers,
} from '../hooks/useQueries';
import { productSchema, type ProductFormValues } from '../lib/validators';
import type { CategoryId, Product } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { cn, formatCurrency, formatDate } from '../lib/utils';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Skeleton';
import { ImageUploadField } from '../components/ui/ImageUploadField';

type AdminTab = 'products' | 'approvals' | 'users';

const DEFAULT_FORM_VALUES: ProductFormValues = {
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

export default function AdminPage() {
  const { user, isSuperAdmin } = useAuth();
  const { showToast } = useToast();

  const { data: categories = [] } = useCategories();
  const { data: products = [], isLoading } = useProducts();
  const { data: changeRequests = [], isLoading: loadingRequests } = useChangeRequests();
  const { data: users = [], isLoading: loadingUsers } = useUsers();

  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();

  const submitChangeRequest = useSubmitChangeRequest();
  const approveChangeRequest = useApproveChangeRequest();
  const rejectChangeRequest = useRejectChangeRequest();

  const approveUser = useApproveUser();
  const rejectUser = useRejectUser();

  const [tab, setTab] = useState<AdminTab>('products');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryId | 'all'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Reject reason modal state (shared for change requests & user registrations)
  const [rejectTarget, setRejectTarget] = useState<
    { type: 'request' | 'user'; id: string; label: string } | null
  >(null);
  const [rejectReason, setRejectReason] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: DEFAULT_FORM_VALUES,
  });

  const watchedImage = watch('image');

  const pendingRequestsCount = changeRequests.filter((r) => r.status === 'pending').length;
  const pendingUsersCount = users.filter((u) => u.status === 'pending').length;

  const openCreateModal = () => {
    setEditing(null);
    reset(DEFAULT_FORM_VALUES);
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditing(product);
    reset({
      name: product.name,
      brand: product.brand,
      category: product.category,
      price: product.price,
      originalPrice: product.originalPrice ?? '',
      unit: product.unit,
      image: product.image,
      stockCount: product.stockCount,
      description: product.description,
      isOrganic: Boolean(product.isOrganic),
      isFeatured: Boolean(product.isFeatured),
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: ProductFormValues) => {
    if (!user) return;
    const normalizedOriginal =
      typeof values.originalPrice === 'number' && !Number.isNaN(values.originalPrice)
        ? values.originalPrice
        : undefined;

    const payload = {
      name: values.name,
      brand: values.brand,
      category: values.category,
      price: values.price,
      originalPrice: normalizedOriginal,
      unit: values.unit,
      image: values.image,
      stockCount: values.stockCount,
      description: values.description,
      isOrganic: values.isOrganic,
      isFeatured: values.isFeatured,
    };

    try {
      if (isSuperAdmin) {
        // Super Admin (Checker) can apply catalog changes directly
        if (editing) {
          await updateProduct.mutateAsync({ id: editing.id, patch: payload });
          showToast({ variant: 'success', title: 'Product updated live', description: values.name });
        } else {
          await createProduct.mutateAsync(payload);
          showToast({ variant: 'success', title: 'Product added live', description: values.name });
        }
      } else {
        // Admin (Maker) submits a pending change request for Super Admin approval
        await submitChangeRequest.mutateAsync({
          action: editing ? 'update' : 'create',
          targetProductId: editing?.id,
          beforeData: editing ?? undefined,
          afterData: payload,
          requestedBy: { id: user.id, name: user.name, email: user.email },
        });
        showToast({
          variant: 'info',
          title: 'Sent for Super Admin approval',
          description: `${editing ? 'Update' : 'New product'} request for "${values.name}" is now pending.`,
        });
        setTab('approvals');
      }
      setModalOpen(false);
    } catch {
      showToast({ variant: 'error', title: 'Save failed', description: 'Please try again.' });
    }
  };

  const handleDelete = async (product: Product) => {
    if (!user) return;
    setConfirmDeleteId(null);
    try {
      if (isSuperAdmin) {
        // Optimistic delete removes the product from the UI immediately before API confirm
        await deleteProduct.mutateAsync(product.id);
        showToast({
          variant: 'warning',
          title: 'Product deleted',
          description: `${product.name} was removed from the live catalog.`,
          action: {
            label: 'Undo',
            onClick: () => {
              createProduct.mutate({
                name: product.name,
                brand: product.brand,
                category: product.category,
                price: product.price,
                originalPrice: product.originalPrice,
                unit: product.unit,
                image: product.image,
                stockCount: product.stockCount,
                description: product.description,
                isOrganic: product.isOrganic,
                isFeatured: product.isFeatured,
              });
              showToast({
                variant: 'success',
                title: 'Product restored',
                description: `${product.name} is back in the catalog.`,
              });
            },
          },
        });
      } else {
        await submitChangeRequest.mutateAsync({
          action: 'delete',
          targetProductId: product.id,
          beforeData: product,
          requestedBy: { id: user.id, name: user.name, email: user.email },
        });
        showToast({
          variant: 'info',
          title: 'Delete request submitted',
          description: `Waiting for Super Admin to approve removing "${product.name}".`,
        });
        setTab('approvals');
      }
    } catch {
      showToast({
        variant: 'error',
        title: 'Delete failed — restored',
        description: `Could not remove ${product.name}. The list has been rolled back.`,
      });
    }
  };

  const handleApproveRequest = async (requestId: string) => {
    if (!user) return;
    try {
      await approveChangeRequest.mutateAsync({
        requestId,
        reviewer: { id: user.id, name: user.name, email: user.email },
      });
      showToast({
        variant: 'success',
        title: 'Change approved & applied',
        description: 'The live store catalog has been updated.',
      });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Could not approve',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget || !user) return;
    try {
      if (rejectTarget.type === 'request') {
        await rejectChangeRequest.mutateAsync({
          requestId: rejectTarget.id,
          reviewer: { id: user.id, name: user.name, email: user.email },
          reason: rejectReason,
        });
        showToast({ variant: 'info', title: 'Request rejected' });
      } else {
        await rejectUser.mutateAsync({
          userId: rejectTarget.id,
          reason: rejectReason,
        });
        showToast({ variant: 'info', title: 'User registration rejected' });
      }
      setRejectTarget(null);
      setRejectReason('');
    } catch {
      showToast({ variant: 'error', title: 'Rejection failed', description: 'Please try again.' });
    }
  };

  const handleApproveUser = async (targetId: string, name: string) => {
    try {
      await approveUser.mutateAsync(targetId);
      showToast({
        variant: 'success',
        title: 'User approved',
        description: `${name} can now sign in to FreshCart.`,
      });
    } catch {
      showToast({ variant: 'error', title: 'Approval failed' });
    }
  };

  const filtered = products.filter((p) => {
    const matchesCat = categoryFilter === 'all' || p.category === categoryFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q || p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  const inStockCount = products.filter((p) => p.inStock).length;
  const outOfStockCount = products.length - inStockCount;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            {isSuperAdmin ? 'Super Admin Console (Checker)' : 'Admin Console (Maker)'}
          </span>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-100">
            Store Operations &amp; Approvals
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            {isSuperAdmin
              ? 'Approve product change requests, verify new customers, or manage inventory directly.'
              : 'Submit product changes for Super Admin review and approve new customer registrations.'}
          </p>
        </div>
        {tab === 'products' && (
          <Button size="lg" onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            {isSuperAdmin ? 'Add Product' : 'Request New Product'}
          </Button>
        )}
      </div>

      {/* Stats */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Live Products', value: products.length, icon: Boxes, tone: 'text-stone-900 dark:text-stone-100' },
          { label: 'In Stock', value: inStockCount, icon: PackageCheck, tone: 'text-emerald-700 dark:text-emerald-400' },
          { label: 'Pending Product Approvals', value: pendingRequestsCount, icon: ClipboardCheck, tone: 'text-amber-600 dark:text-amber-400' },
          { label: 'Pending User Approvals', value: pendingUsersCount, icon: UserCheck, tone: 'text-sky-600 dark:text-sky-400' },
        ].map(({ label, value, icon: Icon, tone }) => (
          <div
            key={label}
            className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900"
          >
            <div>
              <p className="text-xs font-medium text-stone-500 dark:text-stone-400">{label}</p>
              <p className={`mt-1 text-2xl font-extrabold tabular-nums ${tone}`}>{value}</p>
            </div>
            <Icon className="h-6 w-6 text-stone-300 dark:text-stone-700" />
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-stone-200 pb-3 dark:border-stone-800">
        {[
          { id: 'products' as const, label: 'Products', icon: Boxes, count: outOfStockCount ? undefined : undefined },
          { id: 'approvals' as const, label: 'Product Approvals', icon: ClipboardCheck, count: pendingRequestsCount },
          { id: 'users' as const, label: 'User Approvals', icon: Users, count: pendingUsersCount },
        ].map(({ id, label, icon: Icon, count }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors',
              tab === id
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-white text-stone-600 hover:bg-stone-100 dark:bg-stone-900 dark:text-stone-300 dark:hover:bg-stone-800'
            )}
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
            {typeof count === 'number' && count > 0 && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[11px] font-bold',
                  tab === id
                    ? 'bg-white/25 text-white'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                )}
              >
                {count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB 1: PRODUCTS */}
      {tab === 'products' && (
        <>
          {!isSuperAdmin && (
            <div className="mt-4 flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                You are signed in as a <strong>Maker (Admin)</strong>. Any product you add, edit, or
                delete will be queued for <strong>Super Admin</strong> approval before going live.
              </span>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-3.5 dark:border-stone-800 dark:bg-stone-900">
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products or brands..."
                className="h-9 w-full rounded-xl border border-stone-200 bg-stone-50 pl-9 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as CategoryId | 'all')}
              className="h-9 rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm font-medium text-stone-800 focus:border-emerald-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900">
            {isLoading ? (
              <div className="space-y-3 p-5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full" />
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="border-b border-stone-200 bg-stone-50 text-xs font-semibold uppercase text-stone-500 dark:border-stone-800 dark:bg-stone-950/60 dark:text-stone-400">
                    <tr>
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Price</th>
                      <th className="px-4 py-3">Stock</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                    {filtered.map((product) => (
                      <tr
                        key={product.id}
                        className="transition-colors hover:bg-stone-50/70 dark:hover:bg-stone-800/40"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={product.image}
                              alt={product.name}
                              className="h-11 w-11 shrink-0 rounded-lg border border-stone-200 object-cover dark:border-stone-700"
                            />
                            <div>
                              <p className="font-semibold text-stone-900 dark:text-stone-100">
                                {product.name}
                              </p>
                              <p className="text-xs text-stone-500 dark:text-stone-400">
                                {product.brand} • {product.unit}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs font-medium text-stone-600 dark:text-stone-300">
                          {categories.find((c) => c.id === product.category)?.name ?? product.category}
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          <span className="font-bold text-stone-900 dark:text-stone-100">
                            {formatCurrency(product.price)}
                          </span>
                          {product.originalPrice && (
                            <span className="ml-1.5 text-xs text-stone-400 line-through">
                              {formatCurrency(product.originalPrice)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-medium text-stone-700 tabular-nums dark:text-stone-300">
                          {product.stockCount}
                        </td>
                        <td className="px-4 py-3">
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
                        </td>
                        <td className="px-4 py-3 text-right">
                          {confirmDeleteId === product.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                size="sm"
                                variant="danger"
                                isLoading={deleteProduct.isPending || submitChangeRequest.isPending}
                                onClick={() => handleDelete(product)}
                              >
                                {isSuperAdmin ? 'Delete' : 'Request Delete'}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setConfirmDeleteId(null)}
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditModal(product)}
                                aria-label={`Edit ${product.name}`}
                                className="rounded-lg p-2 text-stone-500 hover:bg-emerald-50 hover:text-emerald-700 dark:text-stone-400 dark:hover:bg-emerald-950/60 dark:hover:text-emerald-400"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(product.id)}
                                aria-label={`Delete ${product.name}`}
                                className="rounded-lg p-2 text-stone-500 hover:bg-rose-50 hover:text-rose-600 dark:text-stone-400 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* TAB 2: PRODUCT APPROVALS (MAKER-CHECKER QUEUE) */}
      {tab === 'approvals' && (
        <div className="mt-5 space-y-3">
          {loadingRequests ? (
            Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-28 w-full" />)
          ) : changeRequests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center dark:border-stone-700 dark:bg-stone-900">
              <ClipboardCheck className="mx-auto h-8 w-8 text-stone-400" />
              <p className="mt-3 text-sm font-bold text-stone-900 dark:text-stone-100">
                No product change requests yet
              </p>
              <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                Requests submitted by an Admin (Maker) will appear here for Super Admin review.
              </p>
            </div>
          ) : (
            changeRequests.map((req) => {
              const title = req.afterData?.name ?? req.beforeData?.name ?? 'Unknown product';
              const isOwn = req.requestedBy.id === user?.id;
              return (
                <article
                  key={req.id}
                  className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-stone-400">{req.id}</span>
                        <Badge
                          tone={
                            req.action === 'delete'
                              ? 'rose'
                              : req.action === 'create'
                                ? 'sky'
                                : 'amber'
                          }
                        >
                          {req.action.toUpperCase()}
                        </Badge>
                        <Badge
                          tone={
                            req.status === 'approved'
                              ? 'emerald'
                              : req.status === 'rejected'
                                ? 'rose'
                                : 'amber'
                          }
                        >
                          {req.status}
                        </Badge>
                      </div>
                      <h3 className="mt-2 text-base font-bold text-stone-900 dark:text-stone-100">
                        {title}
                      </h3>
                      <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                        Requested by <strong>{req.requestedBy.name}</strong> ({req.requestedBy.email}) •{' '}
                        {formatDate(req.createdAt)}
                      </p>
                    </div>

                    {req.status === 'pending' && isSuperAdmin && !isOwn && (
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          isLoading={approveChangeRequest.isPending}
                          onClick={() => handleApproveRequest(req.id)}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setRejectTarget({ type: 'request', id: req.id, label: title });
                            setRejectReason('');
                          }}
                        >
                          <X className="h-3.5 w-3.5" />
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Before / After diff */}
                  {req.action === 'update' && req.beforeData && req.afterData && (
                    <div className="mt-4 grid gap-3 rounded-xl bg-stone-50 p-3.5 text-xs sm:grid-cols-2 dark:bg-stone-950/60">
                      <div>
                        <p className="font-bold uppercase text-stone-400">Before</p>
                        <p className="mt-1 text-stone-700 dark:text-stone-300">
                          Price: <strong>{formatCurrency(req.beforeData.price)}</strong> • Stock:{' '}
                          <strong>{req.beforeData.stockCount}</strong>
                        </p>
                      </div>
                      <div>
                        <p className="font-bold uppercase text-emerald-600 dark:text-emerald-400">
                          Proposed After
                        </p>
                        <p className="mt-1 text-stone-900 dark:text-stone-100">
                          Price: <strong>{formatCurrency(req.afterData.price)}</strong> • Stock:{' '}
                          <strong>{req.afterData.stockCount}</strong>
                        </p>
                      </div>
                    </div>
                  )}

                  {req.reviewedBy && (
                    <p className="mt-3 text-xs text-stone-500 dark:text-stone-400">
                      Reviewed by <strong>{req.reviewedBy.name}</strong>
                      {req.reviewedAt ? ` on ${formatDate(req.reviewedAt)}` : ''}
                      {req.rejectionReason && (
                        <span className="ml-1 text-rose-600 dark:text-rose-400">
                          — Reason: {req.rejectionReason}
                        </span>
                      )}
                    </p>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}

      {/* TAB 3: USER APPROVALS */}
      {tab === 'users' && (
        <div className="mt-5 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900">
          {loadingUsers ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-stone-200 bg-stone-50 text-xs font-semibold uppercase text-stone-500 dark:border-stone-800 dark:bg-stone-950/60 dark:text-stone-400">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Joined</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-stone-900 dark:text-stone-100">{u.name}</p>
                        <p className="text-xs text-stone-500 dark:text-stone-400">{u.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={u.role === 'super_admin' ? 'sky' : u.role === 'admin' ? 'amber' : 'stone'}>
                          {u.role.replace('_', ' ')}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          tone={
                            u.status === 'approved'
                              ? 'emerald'
                              : u.status === 'rejected'
                                ? 'rose'
                                : 'amber'
                          }
                        >
                          {u.status}
                        </Badge>
                        {u.rejectionReason && (
                          <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
                            {u.rejectionReason}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-stone-500 dark:text-stone-400">
                        {formatDate(u.memberSince)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {u.status === 'pending' ? (
                          <div className="inline-flex items-center gap-2">
                            <Button
                              size="sm"
                              isLoading={approveUser.isPending}
                              onClick={() => handleApproveUser(u.id, u.name)}
                            >
                              <Check className="h-3.5 w-3.5" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setRejectTarget({ type: 'user', id: u.id, label: u.email });
                                setRejectReason('');
                              }}
                            >
                              <X className="h-3.5 w-3.5" />
                              Reject
                            </Button>
                          </div>
                        ) : u.status === 'rejected' ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleApproveUser(u.id, u.name)}
                          >
                            Approve now
                          </Button>
                        ) : (
                          <span className="text-xs text-stone-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editing ? 'Edit product' : 'Add product'}
        >
          <div
            className="fixed inset-0 bg-stone-900/50 backdrop-blur-[2px]"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-stone-700 dark:bg-stone-900">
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
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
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
                <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  isLoading={
                    createProduct.isPending ||
                    updateProduct.isPending ||
                    submitChangeRequest.isPending
                  }
                >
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
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-stone-900/50 backdrop-blur-[2px]"
            onClick={() => setRejectTarget(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-stone-700 dark:bg-stone-900">
            <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
              Reject {rejectTarget.label}
            </h3>
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              Provide a brief reason for the audit log.
            </p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Price seems incorrect, or incomplete user details..."
              className="mt-4 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
            />
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setRejectTarget(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                isLoading={rejectChangeRequest.isPending || rejectUser.isPending}
                onClick={handleConfirmReject}
              >
                Confirm Reject
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
