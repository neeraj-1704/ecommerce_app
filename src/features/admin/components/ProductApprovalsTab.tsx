import { Check, ClipboardCheck, X } from 'lucide-react';
import type { ChangeRequest } from '@/types';
import { formatCurrency, formatDate } from '@/utils';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';

interface ProductApprovalsTabProps {
  requests: ChangeRequest[];
  isLoading: boolean;
  currentUserId?: string;
  isSuperAdmin: boolean;
  isApproving: boolean;
  onApprove: (requestId: string) => void;
  onReject: (requestId: string, label: string) => void;
}

export function ProductApprovalsTab({
  requests,
  isLoading,
  currentUserId,
  isSuperAdmin,
  isApproving,
  onApprove,
  onReject,
}: ProductApprovalsTabProps) {
  if (isLoading) {
    return (
      <div className="mt-5 space-y-3">
        {Array.from({ length: 2 }).map((_, i) => (
          <Skeleton key={i} className="h-28 w-full" />
        ))}
      </div>
    );
  }

  if (requests.length === 0) {
    return (
      <div className="mt-5 rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center dark:border-stone-700 dark:bg-stone-900">
        <ClipboardCheck className="mx-auto h-8 w-8 text-stone-400" />
        <p className="mt-3 text-sm font-bold text-stone-900 dark:text-stone-100">
          No product change requests yet
        </p>
        <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
          Requests submitted by an Admin (Maker) will appear here for Super Admin review.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-5 animate-[fadeInUp_0.25s_ease-out] space-y-3">
      {requests.map((req) => {
        const title = req.afterData?.name ?? req.beforeData?.name ?? 'Unknown product';
        const isOwn = req.requestedBy.id === currentUserId;
        return (
          <article
            key={req.id}
            className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md dark:border-stone-800 dark:bg-stone-900"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-stone-400">{req.id}</span>
                  <Badge
                    tone={
                      req.action === 'delete' ? 'rose' : req.action === 'create' ? 'sky' : 'amber'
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
                  <Button size="sm" isLoading={isApproving} onClick={() => onApprove(req.id)}>
                    <Check className="h-3.5 w-3.5" />
                    Approve
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => onReject(req.id, title)}>
                    <X className="h-3.5 w-3.5" />
                    Reject
                  </Button>
                </div>
              )}
            </div>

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
      })}
    </div>
  );
}
