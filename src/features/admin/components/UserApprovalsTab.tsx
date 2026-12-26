import { Check, X } from 'lucide-react';
import type { User } from '@/types';
import { formatDate } from '@/utils';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';

interface UserApprovalsTabProps {
  users: User[];
  isLoading: boolean;
  isApproving: boolean;
  onApprove: (userId: string, name: string) => void;
  onReject: (userId: string, email: string) => void;
}

export function UserApprovalsTab({
  users,
  isLoading,
  isApproving,
  onApprove,
  onReject,
}: UserApprovalsTabProps) {
  return (
    <div className="mt-5 animate-[fadeInUp_0.25s_ease-out] overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900">
      {isLoading ? (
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
                <tr
                  key={u.id}
                  className="transition-colors hover:bg-stone-50/70 dark:hover:bg-stone-800/40"
                >
                  <td className="px-4 py-3">
                    <p className="font-semibold text-stone-900 dark:text-stone-100">{u.name}</p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      tone={u.role === 'super_admin' ? 'sky' : u.role === 'admin' ? 'amber' : 'stone'}
                    >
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
                          isLoading={isApproving}
                          onClick={() => onApprove(u.id, u.name)}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => onReject(u.id, u.email)}>
                          <X className="h-3.5 w-3.5" />
                          Reject
                        </Button>
                      </div>
                    ) : u.status === 'rejected' ? (
                      <Button size="sm" variant="outline" onClick={() => onApprove(u.id, u.name)}>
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
  );
}
