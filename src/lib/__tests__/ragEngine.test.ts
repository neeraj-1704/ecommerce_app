import { describe, expect, it } from 'vitest';
import {
  buildKnowledgeIndex,
  extractMaxPrice,
  retrieveRelevantChunks,
  tokenize,
} from '../ragEngine';
import type { Product } from '../../types';

const mockProducts: Product[] = [
  {
    id: 'r-1',
    name: 'Organic Hass Avocados',
    slug: 'organic-hass-avocados',
    brand: 'GreenValley',
    category: 'fruits-veg',
    price: 4.5,
    originalPrice: 6.0,
    unit: 'Pack of 3',
    image: 'https://example.com/avo.jpg',
    rating: 4.9,
    reviewCount: 100,
    inStock: true,
    stockCount: 20,
    isOrganic: true,
    description: 'Creamy organic avocados for toast.',
    highlights: ['USDA Organic'],
  },
  {
    id: 'r-2',
    name: 'Premium Olive Oil',
    slug: 'premium-olive-oil',
    brand: 'TerraSol',
    category: 'pantry',
    price: 12.99,
    unit: '500 ml',
    image: 'https://example.com/oil.jpg',
    rating: 4.8,
    reviewCount: 50,
    inStock: true,
    stockCount: 10,
    isOrganic: false,
    description: 'Single-estate extra virgin olive oil.',
    highlights: ['Cold press'],
  },
];

describe('ragEngine', () => {
  it('tokenizes text and removes stop words with light stemming', () => {
    expect(tokenize('Show me the organic avocados!')).toEqual(['organic', 'avocado']);
  });

  it('extracts maximum price constraints from natural queries', () => {
    expect(extractMaxPrice('organic snacks under $5')).toBe(5);
    expect(extractMaxPrice('items below 12.50')).toBe(12.5);
    expect(extractMaxPrice('fresh milk')).toBeNull();
  });

  it('filters out products over max price and prioritizes organic matches', () => {
    const index = buildKnowledgeIndex(mockProducts);
    const results = retrieveRelevantChunks('organic under $6', index, 5);
    const productIds = results.map((r) => r.chunk.product?.id).filter(Boolean);

    expect(productIds).toContain('r-1');
    expect(productIds).not.toContain('r-2');
  });

  it('retrieves store policy chunks for promo code questions', () => {
    const index = buildKnowledgeIndex(mockProducts);
    const results = retrieveRelevantChunks('what promo codes or discounts do you have?', index, 3);

    expect(results.some((r) => r.chunk.id === 'policy-promos')).toBe(true);
  });
});
