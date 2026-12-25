import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem, Product } from '../types';
import { FREE_DELIVERY_THRESHOLD, PROMO_CODES, STANDARD_DELIVERY_FEE } from '../lib/utils';

interface CartState {
  items: CartItem[];
  promoCode: string | null;
  isDrawerOpen: boolean;

  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;

  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;

  applyPromo: (code: string) => { ok: boolean; message: string };
  removePromo: () => void;

  getItemQuantity: (productId: string) => number;
  getTotalItems: () => number;
  getSubtotal: () => number;
  getDiscount: () => number;
  getDeliveryFee: () => number;
  getTotal: () => number;
}

/**
 * Zustand store with persistence for cart state — ideal for fine-grained subscriptions
 * and frequent updates without causing unnecessary tree-wide Context re-renders.
 */
export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      promoCode: null,
      isDrawerOpen: false,

      openDrawer: () => set({ isDrawerOpen: true }),
      closeDrawer: () => set({ isDrawerOpen: false }),
      toggleDrawer: () => set((state) => ({ isDrawerOpen: !state.isDrawerOpen })),

      addItem: (product, quantity = 1) => {
        if (!product.inStock) return;
        set((state) => {
          const existing = state.items.find((i) => i.product.id === product.id);
          if (existing) {
            const nextQty = Math.min(existing.quantity + quantity, product.stockCount);
            return {
              items: state.items.map((i) =>
                i.product.id === product.id ? { ...i, quantity: nextQty } : i
              ),
            };
          }
          return {
            items: [...state.items, { product, quantity: Math.min(quantity, product.stockCount) }],
          };
        });
      },

      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter((i) => i.product.id !== productId),
        })),

      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId);
          return;
        }
        set((state) => ({
          items: state.items.map((i) =>
            i.product.id === productId
              ? { ...i, quantity: Math.min(quantity, i.product.stockCount) }
              : i
          ),
        }));
      },

      clearCart: () => set({ items: [], promoCode: null }),

      applyPromo: (rawCode) => {
        const code = rawCode.trim().toUpperCase();
        const promo = PROMO_CODES[code];
        if (!promo) {
          return { ok: false, message: 'Invalid promo code. Try FRESH10 or SAVE20.' };
        }
        const subtotal = get().getSubtotal();
        if (subtotal < promo.minSubtotal) {
          return {
            ok: false,
            message: `${code} requires a minimum subtotal of $${promo.minSubtotal}.`,
          };
        }
        set({ promoCode: code });
        return { ok: true, message: `Promo ${code} applied (${promo.discountPercent}% off)!` };
      },

      removePromo: () => set({ promoCode: null }),

      getItemQuantity: (productId) =>
        get().items.find((i) => i.product.id === productId)?.quantity ?? 0,

      getTotalItems: () => get().items.reduce((sum, item) => sum + item.quantity, 0),

      getSubtotal: () =>
        get().items.reduce((sum, item) => sum + item.product.price * item.quantity, 0),

      getDiscount: () => {
        const code = get().promoCode;
        if (!code) return 0;
        const promo = PROMO_CODES[code];
        if (!promo) return 0;
        const subtotal = get().getSubtotal();
        if (subtotal < promo.minSubtotal) return 0;
        return Number(((subtotal * promo.discountPercent) / 100).toFixed(2));
      },

      getDeliveryFee: () => {
        const subtotal = get().getSubtotal();
        if (subtotal === 0) return 0;
        return subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
      },

      getTotal: () => {
        const subtotal = get().getSubtotal();
        const discount = get().getDiscount();
        const delivery = get().getDeliveryFee();
        return Math.max(0, Number((subtotal - discount + delivery).toFixed(2)));
      },
    }),
    {
      name: 'freshcart_cart_v1',
      partialize: (state) => ({ items: state.items, promoCode: state.promoCode }),
    }
  )
);
