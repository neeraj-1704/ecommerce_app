import { beforeEach, describe, expect, it } from 'vitest';
import { useCartStore } from '../useCartStore';
import type { Product } from '../../types';

const mockApple: Product = {
  id: 't-1',
  name: 'Test Apples',
  slug: 'test-apples',
  brand: 'TestFarm',
  category: 'fruits-veg',
  price: 10,
  originalPrice: 12,
  unit: '1 kg',
  image: 'https://example.com/apple.jpg',
  rating: 4.8,
  reviewCount: 10,
  inStock: true,
  stockCount: 5,
  description: 'Crisp test apples for unit testing.',
  highlights: ['Fresh'],
};

const mockOil: Product = {
  id: 't-2',
  name: 'Test Olive Oil',
  slug: 'test-olive-oil',
  brand: 'TerraSol',
  category: 'pantry',
  price: 25,
  unit: '500 ml',
  image: 'https://example.com/oil.jpg',
  rating: 4.9,
  reviewCount: 25,
  inStock: true,
  stockCount: 10,
  description: 'Extra virgin olive oil for unit testing.',
  highlights: ['Cold-pressed'],
};

const outOfStockItem: Product = {
  ...mockApple,
  id: 't-3',
  inStock: false,
  stockCount: 0,
};

describe('useCartStore', () => {
  beforeEach(() => {
    useCartStore.setState({ items: [], promoCode: null, isDrawerOpen: false });
  });

  it('adds items and calculates subtotal, delivery fee, and total', () => {
    useCartStore.getState().addItem(mockApple, 2);

    const state = useCartStore.getState();
    expect(state.getTotalItems()).toBe(2);
    expect(state.getSubtotal()).toBe(20);
    expect(state.getDeliveryFee()).toBe(4.99);
    expect(state.getTotal()).toBe(24.99);
  });

  it('unlocks free delivery at $35 threshold', () => {
    useCartStore.getState().addItem(mockApple, 1); // $10
    useCartStore.getState().addItem(mockOil, 1); // $25 -> $35 total

    const state = useCartStore.getState();
    expect(state.getSubtotal()).toBe(35);
    expect(state.getDeliveryFee()).toBe(0);
    expect(state.getTotal()).toBe(35);
  });

  it('clamps quantity to product stockCount and ignores out-of-stock items', () => {
    useCartStore.getState().addItem(outOfStockItem, 1);
    expect(useCartStore.getState().items).toHaveLength(0);

    useCartStore.getState().addItem(mockApple, 10);
    expect(useCartStore.getState().getItemQuantity(mockApple.id)).toBe(5);
  });

  it('removes an item when quantity is updated to 0 or below', () => {
    useCartStore.getState().addItem(mockApple, 2);
    useCartStore.getState().updateQuantity(mockApple.id, 0);
    expect(useCartStore.getState().items).toHaveLength(0);
    expect(useCartStore.getState().getTotal()).toBe(0);
  });

  it('applies valid promo codes and enforces minimum subtotal rules', () => {
    useCartStore.getState().addItem(mockApple, 1); // $10

    const bad = useCartStore.getState().applyPromo('INVALID');
    expect(bad.ok).toBe(false);

    const tooLow = useCartStore.getState().applyPromo('FRESH10');
    expect(tooLow.ok).toBe(false);

    useCartStore.getState().addItem(mockApple, 1); // $20
    const applied = useCartStore.getState().applyPromo('fresh10');
    expect(applied.ok).toBe(true);
    expect(useCartStore.getState().getDiscount()).toBe(2);
    expect(useCartStore.getState().getTotal()).toBe(22.99); // $20 - $2 + $4.99
  });

  it('applies SAVE20 on orders over $50', () => {
    useCartStore.getState().addItem(mockOil, 2); // $50 -> free delivery
    const applied = useCartStore.getState().applyPromo('SAVE20');
    expect(applied.ok).toBe(true);
    expect(useCartStore.getState().getDiscount()).toBe(10);
    expect(useCartStore.getState().getDeliveryFee()).toBe(0);
    expect(useCartStore.getState().getTotal()).toBe(40);
  });

  it('clears cart and promo code together', () => {
    useCartStore.getState().addItem(mockOil, 2);
    useCartStore.getState().applyPromo('SAVE20');
    useCartStore.getState().clearCart();

    expect(useCartStore.getState().items).toHaveLength(0);
    expect(useCartStore.getState().promoCode).toBeNull();
    expect(useCartStore.getState().getSubtotal()).toBe(0);
  });
});
