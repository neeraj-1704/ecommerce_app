import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ProductCard } from '../ProductCard';
import { ToastProvider } from '../../../context/ToastContext';
import { useCartStore } from '../../../store/useCartStore';
import { useWishlistStore } from '../../../store/useWishlistStore';
import type { Product } from '../../../types';

const sampleProduct: Product = {
  id: 'p-test-1',
  name: 'Organic Hass Avocados',
  slug: 'organic-hass-avocados',
  brand: 'GreenValley Farms',
  category: 'fruits-veg',
  price: 4.99,
  originalPrice: 6.49,
  unit: 'Pack of 3',
  image: 'https://example.com/avocado.jpg',
  rating: 4.8,
  reviewCount: 120,
  inStock: true,
  stockCount: 5,
  isOrganic: true,
  description: 'Creamy organic Hass avocados.',
  highlights: ['USDA Organic'],
};

function renderCard(product: Product = sampleProduct) {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <ProductCard product={product} />
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('ProductCard', () => {
  beforeEach(() => {
    useCartStore.setState({ items: [], promoCode: null, isDrawerOpen: false });
    useWishlistStore.setState({ productIds: [] });
  });

  it('renders product details, discount badge, and organic label', () => {
    renderCard();

    expect(screen.getByText('Organic Hass Avocados')).toBeInTheDocument();
    expect(screen.getByText('GreenValley Farms')).toBeInTheDocument();
    expect(screen.getByText('$4.99')).toBeInTheDocument();
    expect(screen.getByText('$6.49')).toBeInTheDocument();
    expect(screen.getByText('-23%')).toBeInTheDocument();
    expect(screen.getByText('Organic')).toBeInTheDocument();
  });

  it('adds item to cart on click and switches to quantity stepper', async () => {
    const user = userEvent.setup();
    renderCard();

    await user.click(screen.getByRole('button', { name: /add/i }));

    expect(useCartStore.getState().getItemQuantity(sampleProduct.id)).toBe(1);
    expect(screen.getByRole('button', { name: /increase quantity/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /increase quantity/i }));
    expect(useCartStore.getState().getItemQuantity(sampleProduct.id)).toBe(2);
  });

  it('toggles wishlist state when heart button is clicked', async () => {
    const user = userEvent.setup();
    renderCard();

    const saveBtn = screen.getByRole('button', { name: /save to wishlist/i });
    await user.click(saveBtn);
    expect(useWishlistStore.getState().productIds).toContain(sampleProduct.id);

    await user.click(screen.getByRole('button', { name: /remove from wishlist/i }));
    expect(useWishlistStore.getState().productIds).not.toContain(sampleProduct.id);
  });

  it('disables add button and shows sold out state when out of stock', () => {
    renderCard({ ...sampleProduct, inStock: false, stockCount: 0 });

    expect(screen.getByText('Sold out')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^add$/i })).not.toBeInTheDocument();
  });
});
