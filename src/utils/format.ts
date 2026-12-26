import { clsx } from '@/lib/clsx';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export function getDiscountPercent(price: number, originalPrice?: number): number | null {
  if (!originalPrice || originalPrice <= price) return null;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

export function formatDate(isoDate: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(isoDate));
}

export function cn(...inputs: Array<string | false | null | undefined>): string {
  return clsx(...inputs);
}

export const DELIVERY_SLOTS = [
  { id: 'express-30m' as const, label: 'Express 30 mins', note: 'Arrives in ~25–35 min', extraFee: 1.99 },
  { id: 'today-evening' as const, label: 'Today, 6 PM – 9 PM', note: 'Standard slot', extraFee: 0 },
  { id: 'tomorrow-morning' as const, label: 'Tomorrow, 7 AM – 10 AM', note: 'Fresh morning drop', extraFee: 0 },
  { id: 'tomorrow-evening' as const, label: 'Tomorrow, 5 PM – 8 PM', note: 'Standard slot', extraFee: 0 },
];

export const FREE_DELIVERY_THRESHOLD = 35;
export const STANDARD_DELIVERY_FEE = 4.99;

export const PROMO_CODES: Record<string, { discountPercent: number; minSubtotal: number; label: string }> = {
  FRESH10: { discountPercent: 10, minSubtotal: 20, label: '10% off orders over $20' },
  SAVE20: { discountPercent: 20, minSubtotal: 50, label: '20% off orders over $50' },
};
