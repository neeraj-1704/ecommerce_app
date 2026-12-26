import { Button } from '@/components/ui/Button';

interface RejectReasonModalProps {
  label: string | null;
  reason: string;
  isSubmitting: boolean;
  onReasonChange: (next: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

export function RejectReasonModal({
  label,
  reason,
  isSubmitting,
  onReasonChange,
  onCancel,
  onConfirm,
}: RejectReasonModalProps) {
  if (!label) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-[2px]" onClick={onCancel} />
      <div className="relative z-10 w-full max-w-md animate-[fadeInUp_0.2s_ease-out] rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-stone-700 dark:bg-stone-900">
        <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">Reject {label}</h3>
        <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
          Provide a brief reason for the audit log.
        </p>
        <textarea
          rows={3}
          value={reason}
          onChange={(e) => onReasonChange(e.target.value)}
          placeholder="e.g. Price seems incorrect, or incomplete user details..."
          className="mt-4 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
        />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="danger" size="sm" isLoading={isSubmitting} onClick={onConfirm}>
            Confirm Reject
          </Button>
        </div>
      </div>
    </div>
  );
}
