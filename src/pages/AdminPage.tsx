import { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  ClipboardCheck,
  PackageCheck,
  Plus,
  Search,
  UserCheck,
  Users,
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
import type { ProductFormValues } from '../lib/validators';
import type { CategoryId, Product } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { cn } from '../lib/utils';
import { Button } from '../components/ui/Button';
import { Skeleton } from '../components/ui/Skeleton';
import { AdminAnalytics } from '../components/admin/AdminAnalytics';
import { ProductsDataTable } from '../components/admin/ProductsDataTable';
import { ProductApprovalsTab } from '../components/admin/ProductApprovalsTab';
import { UserApprovalsTab } from '../components/admin/UserApprovalsTab';
import { ProductFormModal } from '../components/admin/ProductFormModal';
import { RejectReasonModal } from '../components/admin/RejectReasonModal';

type AdminTab = 'products' | 'analytics' | 'approvals' | 'users';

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

  const [rejectTarget, setRejectTarget] = useState<
    { type: 'request' | 'user'; id: string; label: string } | null
  >(null);
  const [rejectReason, setRejectReason] = useState('');

  const pendingRequestsCount = changeRequests.filter((r) => r.status === 'pending').length;
  const pendingUsersCount = users.filter((u) => u.status === 'pending').length;
  const inStockCount = products.filter((p) => p.inStock).length;

  const filtered = products.filter((p) => {
    const matchesCat = categoryFilter === 'all' || p.category === categoryFilter;
    const q = search.trim().toLowerCase();
    return matchesCat && (!q || p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q));
  });

  const handleSaveProduct = async (values: ProductFormValues) => {
    if (!user) return;
    const payload = {
      name: values.name,
      brand: values.brand,
      category: values.category,
      price: values.price,
      originalPrice:
        typeof values.originalPrice === 'number' && !Number.isNaN(values.originalPrice)
          ? values.originalPrice
          : undefined,
      unit: values.unit,
      image: values.image,
      stockCount: values.stockCount,
      description: values.description,
      isOrganic: values.isOrganic,
      isFeatured: values.isFeatured,
    };

    try {
      if (isSuperAdmin) {
        if (editing) {
          await updateProduct.mutateAsync({ id: editing.id, patch: payload });
          showToast({ variant: 'success', title: 'Product updated live', description: values.name });
        } else {
          await createProduct.mutateAsync(payload);
          showToast({ variant: 'success', title: 'Product added live', description: values.name });
        }
      } else {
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
        await rejectUser.mutateAsync({ userId: rejectTarget.id, reason: rejectReason });
        showToast({ variant: 'info', title: 'User registration rejected' });
      }
      setRejectTarget(null);
      setRejectReason('');
    } catch {
      showToast({ variant: 'error', title: 'Rejection failed', description: 'Please try again.' });
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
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
              ? 'Approve product change requests, view analytics, or manage inventory directly.'
              : 'Submit product changes for Super Admin review and track approvals.'}
          </p>
        </div>
        {tab === 'products' && (
          <Button
            size="lg"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            {isSuperAdmin ? 'Add Product' : 'Request New Product'}
          </Button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Live Products', value: products.length, icon: Boxes, tone: 'text-stone-900 dark:text-stone-100' },
          { label: 'In Stock', value: inStockCount, icon: PackageCheck, tone: 'text-emerald-700 dark:text-emerald-400' },
          { label: 'Pending Product Approvals', value: pendingRequestsCount, icon: ClipboardCheck, tone: 'text-amber-600 dark:text-amber-400' },
          { label: 'Pending User Approvals', value: pendingUsersCount, icon: UserCheck, tone: 'text-sky-600 dark:text-sky-400' },
        ].map(({ label, value, icon: Icon, tone }) => (
          <div
            key={label}
            className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md dark:border-stone-800 dark:bg-stone-900 dark:hover:border-emerald-700"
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
          { id: 'products' as const, label: 'Products', icon: Boxes },
          { id: 'analytics' as const, label: 'Analytics', icon: BarChart3 },
          { id: 'approvals' as const, label: 'Product Approvals', icon: ClipboardCheck, count: pendingRequestsCount },
          { id: 'users' as const, label: 'User Approvals', icon: Users, count: pendingUsersCount },
        ].map(({ id, label, icon: Icon, count }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all active:scale-95',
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
                className="h-9 w-full rounded-xl border border-stone-200 bg-stone-50 pl-9 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:bg-stone-900"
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
              <ProductsDataTable
                products={filtered}
                categories={categories}
                isSuperAdmin={isSuperAdmin}
                confirmDeleteId={confirmDeleteId}
                isDeleting={deleteProduct.isPending || submitChangeRequest.isPending}
                onEdit={(product) => {
                  setEditing(product);
                  setModalOpen(true);
                }}
                onRequestDelete={setConfirmDeleteId}
                onConfirmDelete={handleDelete}
              />
            )}
          </div>
        </>
      )}

      {tab === 'analytics' && (
        <div className="animate-[fadeInUp_0.25s_ease-out]">
          <AdminAnalytics products={products} categories={categories} />
        </div>
      )}

      {tab === 'approvals' && (
        <ProductApprovalsTab
          requests={changeRequests}
          isLoading={loadingRequests}
          currentUserId={user?.id}
          isSuperAdmin={isSuperAdmin}
          isApproving={approveChangeRequest.isPending}
          onApprove={handleApproveRequest}
          onReject={(id, label) => {
            setRejectTarget({ type: 'request', id, label });
            setRejectReason('');
          }}
        />
      )}

      {tab === 'users' && (
        <UserApprovalsTab
          users={users}
          isLoading={loadingUsers}
          isApproving={approveUser.isPending}
          onApprove={handleApproveUser}
          onReject={(id, email) => {
            setRejectTarget({ type: 'user', id, label: email });
            setRejectReason('');
          }}
        />
      )}

      <ProductFormModal
        open={modalOpen}
        editing={editing}
        categories={categories}
        isSuperAdmin={isSuperAdmin}
        isSubmitting={
          createProduct.isPending || updateProduct.isPending || submitChangeRequest.isPending
        }
        onClose={() => setModalOpen(false)}
        onSubmitValues={handleSaveProduct}
      />

      <RejectReasonModal
        label={rejectTarget?.label ?? null}
        reason={rejectReason}
        isSubmitting={rejectChangeRequest.isPending || rejectUser.isPending}
        onReasonChange={setRejectReason}
        onCancel={() => setRejectTarget(null)}
        onConfirm={handleConfirmReject}
      />
    </div>
  );
}
