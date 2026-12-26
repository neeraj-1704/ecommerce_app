import { useState } from 'react';
import { CreditCard, Lock, ShieldCheck, Smartphone, X } from 'lucide-react';
import { formatCurrency } from '@/utils';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

interface TestPaymentModalProps {
  open: boolean;
  amount: number;
  method: 'card' | 'upi';
  initialUpiId?: string;
  onCancel: () => void;
  onSuccess: () => Promise<void>;
}

/**
 * Simulated Stripe / Razorpay test-mode payment gateway.
 * Swap this modal's submit handler with your backend PaymentIntent / Order endpoint in production.
 */
export function TestPaymentModal({
  open,
  amount,
  method,
  initialUpiId = '',
  onCancel,
  onSuccess,
}: TestPaymentModalProps) {
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [expiry, setExpiry] = useState('12/28');
  const [cvc, setCvc] = useState('424');
  const [upiId, setUpiId] = useState(initialUpiId || 'success@razorpay');
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  if (!open) return null;

  const handlePay = async () => {
    setError(null);
    setProcessing(true);

    await new Promise((r) => setTimeout(r, 900));

    if (method === 'card') {
      const digits = cardNumber.replace(/\s+/g, '');
      if (digits.length < 12) {
        setProcessing(false);
        setError('Enter a valid test card number (e.g. 4242 4242 4242 4242).');
        return;
      }
      if (digits.endsWith('0002')) {
        setProcessing(false);
        setError('Card declined in test mode. Use 4242 4242 4242 4242 to succeed.');
        return;
      }
    } else {
      if (!upiId.includes('@')) {
        setProcessing(false);
        setError('Enter a valid UPI ID (e.g. success@razorpay).');
        return;
      }
      if (upiId.toLowerCase().startsWith('fail@')) {
        setProcessing(false);
        setError('UPI payment failed in test mode. Use success@razorpay to succeed.');
        return;
      }
    }

    try {
      await onSuccess();
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Test mode payment"
    >
      <div className="fixed inset-0 bg-stone-900/55 backdrop-blur-[2px]" onClick={onCancel} />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl dark:border-stone-700 dark:bg-stone-900">
        <div className="flex items-center justify-between border-b border-stone-100 bg-emerald-700 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            {method === 'card' ? (
              <CreditCard className="h-5 w-5" />
            ) : (
              <Smartphone className="h-5 w-5" />
            )}
            <div>
              <p className="text-sm font-bold">
                {method === 'card' ? 'Stripe Test Card' : 'Razorpay Test UPI'}
              </p>
              <p className="text-[11px] text-emerald-100">Sandbox mode • No real charge</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={processing}
            aria-label="Cancel payment"
            className="rounded-lg p-1 text-emerald-100 hover:bg-emerald-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <div className="flex items-center justify-between rounded-xl bg-stone-50 px-4 py-3 dark:bg-stone-800">
            <span className="text-xs font-medium text-stone-500 dark:text-stone-400">
              Amount to authorize
            </span>
            <span className="text-lg font-extrabold text-stone-900 tabular-nums dark:text-stone-100">
              {formatCurrency(amount)}
            </span>
          </div>

          {method === 'card' ? (
            <div className="space-y-3">
              <Input
                label="Test Card Number"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                hint="Use 4242...4242 for success, or end in 0002 to test decline."
              />
              <div className="grid grid-cols-2 gap-3">
                <Input label="Expiry" value={expiry} onChange={(e) => setExpiry(e.target.value)} />
                <Input label="CVC" value={cvc} onChange={(e) => setCvc(e.target.value)} />
              </div>
            </div>
          ) : (
            <Input
              label="Test UPI ID"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              hint="Use success@razorpay to succeed, or fail@razorpay to simulate failure."
            />
          )}

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </div>
          )}

          <Button size="lg" className="w-full" isLoading={processing} onClick={handlePay}>
            <Lock className="h-4 w-4" />
            Pay {formatCurrency(amount)} (Test Mode)
          </Button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-stone-400">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Simulated gateway ready to connect to a real backend later
          </p>
        </div>
      </div>
    </div>
  );
}
