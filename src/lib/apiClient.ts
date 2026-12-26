import { env } from '@/config/env';
import { CATEGORIES, PRODUCTS } from '@/features/products/api/catalog';
import { readStoredAccounts, saveStoredAccounts } from '@/features/auth';
import type {
  Category,
  ChangeRequest,
  ChangeRequestAction,
  ChangeRequestActor,
  Order,
  Product,
  ProductFilters,
  ProductPayload,
  ProductReview,
  User,
} from '@/types';

const ORDERS_STORAGE_KEY = 'freshcart_orders_v1';
const REVIEWS_STORAGE_KEY = 'freshcart_reviews_v1';
const CATALOG_STORAGE_KEY = 'freshcart_catalog_v2';
const CHANGE_REQUESTS_KEY = 'freshcart_change_requests_v1';

/**
 * Calls the standalone Node.js REST API (`../freshcart-server/server.mjs`) via Vite's `/api` proxy.
 */
async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${env.apiBaseUrl}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    throw new Error(`API ${response.status}: ${response.statusText}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

function readChangeRequests(): ChangeRequest[] {
  try {
    const raw = localStorage.getItem(CHANGE_REQUESTS_KEY);
    return raw ? (JSON.parse(raw) as ChangeRequest[]) : [];
  } catch {
    return [];
  }
}

function saveChangeRequests(requests: ChangeRequest[]): void {
  localStorage.setItem(CHANGE_REQUESTS_KEY, JSON.stringify(requests));
}

function readCatalog(): Product[] {
  try {
    const raw = localStorage.getItem(CATALOG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Product[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback to seed catalog
  }
  return [...PRODUCTS];
}

function saveCatalog(products: Product[]): void {
  localStorage.setItem(CATALOG_STORAGE_KEY, JSON.stringify(products));
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const SEED_REVIEWS: Record<string, ProductReview[]> = {
  'p-101': [
    {
      id: 'r-seed-1',
      productId: 'p-101',
      authorName: 'Maya Patel',
      rating: 5,
      title: 'Perfectly ripe and creamy',
      comment: 'All three avocados arrived spotless and were ready for toast the very next morning.',
      createdAt: '2026-12-18T14:20:00.000Z',
      verifiedPurchase: true,
    },
    {
      id: 'r-seed-2',
      productId: 'p-101',
      authorName: 'Daniel Kim',
      rating: 5,
      title: 'Great value for organic',
      comment: 'Love the plastic-free pack and consistent quality every time I reorder.',
      createdAt: '2026-12-11T09:15:00.000Z',
      verifiedPurchase: true,
    },
  ],
  'p-201': [
    {
      id: 'r-seed-3',
      productId: 'p-201',
      authorName: 'Sarah Jenkins',
      rating: 5,
      title: 'Tastes genuinely fresh',
      comment: 'Rich, creamy milk that makes morning coffee noticeably better.',
      createdAt: '2026-12-15T08:05:00.000Z',
      verifiedPurchase: true,
    },
  ],
  'p-301': [
    {
      id: 'r-seed-4',
      productId: 'p-301',
      authorName: 'Omar Hassan',
      rating: 5,
      title: 'Incredible crust!',
      comment: 'Crisp on the outside and wonderfully chewy inside. Best store-bought sourdough.',
      createdAt: '2026-12-19T17:45:00.000Z',
      verifiedPurchase: true,
    },
  ],
};

function readStoredReviews(): ProductReview[] {
  try {
    const raw = localStorage.getItem(REVIEWS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ProductReview[]) : [];
  } catch {
    return [];
  }
}

function saveStoredReviews(reviews: ProductReview[]): void {
  localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(reviews));
}

// Simulated network latency so TanStack Query loading states & caching feel authentic
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function readStoredOrders(): Order[] {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Order[]) : [];
  } catch {
    return [];
  }
}

function saveStoredOrders(orders: Order[]): void {
  localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
}

export const api = {
  async getCategories(): Promise<Category[]> {
    try {
      return await requestJson<Category[]>('/categories');
    } catch {
      return CATEGORIES;
    }
  },

  async getProducts(filters: ProductFilters = {}): Promise<Product[]> {
    try {
      const params = new URLSearchParams();
      if (filters.category && filters.category !== 'all') params.set('category', filters.category);
      if (filters.query && filters.query.trim()) params.set('q', filters.query.trim());
      if (filters.organicOnly) params.set('organicOnly', 'true');
      if (filters.inStockOnly) params.set('inStockOnly', 'true');
      if (typeof filters.minPrice === 'number') params.set('minPrice', String(filters.minPrice));
      if (typeof filters.maxPrice === 'number') params.set('maxPrice', String(filters.maxPrice));
      if (filters.sort) params.set('sort', filters.sort);

      const qs = params.toString();
      return await requestJson<Product[]>(qs ? `/products?${qs}` : '/products');
    } catch {
      // Fallback to local catalog if Node.js backend is not running
    }

    let results = [...readCatalog()];

    if (filters.category && filters.category !== 'all') {
      results = results.filter((p) => p.category === filters.category);
    }

    if (filters.query && filters.query.trim()) {
      const q = filters.query.trim().toLowerCase();
      results = results.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      );
    }

    if (filters.organicOnly) {
      results = results.filter((p) => Boolean(p.isOrganic));
    }

    if (filters.inStockOnly) {
      results = results.filter((p) => p.inStock);
    }

    if (typeof filters.minPrice === 'number') {
      results = results.filter((p) => p.price >= filters.minPrice!);
    }

    if (typeof filters.maxPrice === 'number') {
      results = results.filter((p) => p.price <= filters.maxPrice!);
    }

    switch (filters.sort) {
      case 'price-asc':
        results.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        results.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        results.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
        break;
      case 'discount':
        results.sort((a, b) => {
          const da = a.originalPrice ? (a.originalPrice - a.price) / a.originalPrice : 0;
          const db = b.originalPrice ? (b.originalPrice - b.price) / b.originalPrice : 0;
          return db - da;
        });
        break;
      case 'featured':
      default:
        results.sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));
        break;
    }

    return results;
  },

  async getProductById(id: string): Promise<Product | null> {
    try {
      return await requestJson<Product>(`/products/${encodeURIComponent(id)}`);
    } catch {
      return readCatalog().find((p) => p.id === id || p.slug === id) ?? null;
    }
  },

  async getRelatedProducts(product: Product): Promise<Product[]> {
    try {
      return await requestJson<Product[]>(`/products/${encodeURIComponent(product.id)}/related`);
    } catch {
      return readCatalog()
        .filter((p) => p.category === product.category && p.id !== product.id)
        .slice(0, 4);
    }
  },

  async createProduct(input: {
    name: string;
    brand: string;
    category: Product['category'];
    price: number;
    originalPrice?: number;
    unit: string;
    image: string;
    stockCount: number;
    description: string;
    isOrganic?: boolean;
    isFeatured?: boolean;
  }): Promise<Product> {
    try {
      return await requestJson<Product>('/products', {
        method: 'POST',
        body: JSON.stringify(input),
      });
    } catch {
      // Fallback to local storage if Node.js backend is not running
    }
    await delay(250);
    const catalog = readCatalog();
    const id = `p-${Date.now()}`;
    const baseSlug = slugify(input.name) || id;
    const slug = catalog.some((p) => p.slug === baseSlug) ? `${baseSlug}-${id.slice(-4)}` : baseSlug;

    const newProduct: Product = {
      id,
      slug,
      name: input.name,
      brand: input.brand,
      category: input.category,
      price: Number(input.price.toFixed(2)),
      originalPrice:
        input.originalPrice && input.originalPrice > input.price
          ? Number(input.originalPrice.toFixed(2))
          : undefined,
      unit: input.unit,
      image: input.image,
      rating: 4.5,
      reviewCount: 0,
      inStock: input.stockCount > 0,
      stockCount: input.stockCount,
      isOrganic: Boolean(input.isOrganic),
      isFeatured: Boolean(input.isFeatured),
      description: input.description,
      highlights: ['Freshly added to catalog', 'Quality checked before dispatch'],
    };

    saveCatalog([newProduct, ...catalog]);
    return newProduct;
  },

  async updateProduct(
    id: string,
    patch: {
      name: string;
      brand: string;
      category: Product['category'];
      price: number;
      originalPrice?: number;
      unit: string;
      image: string;
      stockCount: number;
      description: string;
      isOrganic?: boolean;
      isFeatured?: boolean;
    }
  ): Promise<Product> {
    try {
      return await requestJson<Product>(`/products/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
    } catch {
      // Fallback to local storage if Node.js backend is not running
    }
    await delay(250);
    const catalog = readCatalog();
    const existing = catalog.find((p) => p.id === id);
    if (!existing) throw new Error('Product not found');

    const updated: Product = {
      ...existing,
      name: patch.name,
      brand: patch.brand,
      category: patch.category,
      price: Number(patch.price.toFixed(2)),
      originalPrice:
        patch.originalPrice && patch.originalPrice > patch.price
          ? Number(patch.originalPrice.toFixed(2))
          : undefined,
      unit: patch.unit,
      image: patch.image,
      stockCount: patch.stockCount,
      inStock: patch.stockCount > 0,
      isOrganic: Boolean(patch.isOrganic),
      isFeatured: Boolean(patch.isFeatured),
      description: patch.description,
    };

    saveCatalog(catalog.map((p) => (p.id === id ? updated : p)));
    return updated;
  },

  async deleteProduct(id: string): Promise<void> {
    try {
      await requestJson<void>(`/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
      return;
    } catch {
      // Fallback to local storage if Node.js backend is not running
    }
    await delay(200);
    const next = readCatalog().filter((p) => p.id !== id);
    saveCatalog(next);
  },

  async getOrders(userId: string): Promise<Order[]> {
    try {
      return await requestJson<Order[]>(`/orders?userId=${encodeURIComponent(userId)}`);
    } catch {
      return readStoredOrders()
        .filter((order) => order.userId === userId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
  },

  async createOrder(orderInput: Omit<Order, 'id' | 'createdAt' | 'status'>): Promise<Order> {
    try {
      return await requestJson<Order>('/orders', {
        method: 'POST',
        body: JSON.stringify(orderInput),
      });
    } catch {
      // Fallback to local storage if Node.js backend is not running
    }
    await delay(250);
    const newOrder: Order = {
      ...orderInput,
      id: `FC-${Math.floor(100000 + Math.random() * 900000)}`,
      createdAt: new Date().toISOString(),
      status: 'Confirmed',
    };
    const existing = readStoredOrders();
    saveStoredOrders([newOrder, ...existing]);
    return newOrder;
  },

  async getReviews(productId: string): Promise<ProductReview[]> {
    try {
      return await requestJson<ProductReview[]>(`/reviews?productId=${encodeURIComponent(productId)}`);
    } catch {
      const custom = readStoredReviews().filter((r) => r.productId === productId);
      const seeded = SEED_REVIEWS[productId] ?? [];
      return [...custom, ...seeded].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
  },

  async addReview(
    input: Omit<ProductReview, 'id' | 'createdAt' | 'verifiedPurchase'>
  ): Promise<ProductReview> {
    try {
      return await requestJson<ProductReview>('/reviews', {
        method: 'POST',
        body: JSON.stringify(input),
      });
    } catch {
      // Fallback to local storage if Node.js backend is not running
    }
    await delay(300);
    const newReview: ProductReview = {
      ...input,
      id: `r-${Date.now()}`,
      createdAt: new Date().toISOString(),
      verifiedPurchase: true,
    };
    const existing = readStoredReviews();
    saveStoredReviews([newReview, ...existing]);
    return newReview;
  },

  // --- User Approval (Customer Onboarding Maker-Checker) ---
  async getUsers(): Promise<User[]> {
    return readStoredAccounts()
      .map((a) => a.user)
      .sort((a, b) => {
        if (a.status === 'pending' && b.status !== 'pending') return -1;
        if (b.status === 'pending' && a.status !== 'pending') return 1;
        return new Date(b.memberSince).getTime() - new Date(a.memberSince).getTime();
      });
  },

  async approveUser(userId: string): Promise<User> {
    await delay(200);
    const accounts = readStoredAccounts();
    const target = accounts.find((a) => a.user.id === userId);
    if (!target) throw new Error('User not found');

    const updated: User = { ...target.user, status: 'approved', rejectionReason: undefined };
    saveStoredAccounts(accounts.map((a) => (a.user.id === userId ? { ...a, user: updated } : a)));
    return updated;
  },

  async rejectUser(userId: string, reason: string): Promise<User> {
    await delay(200);
    const accounts = readStoredAccounts();
    const target = accounts.find((a) => a.user.id === userId);
    if (!target) throw new Error('User not found');

    const updated: User = {
      ...target.user,
      status: 'rejected',
      rejectionReason: reason.trim() || 'Did not meet verification requirements.',
    };
    saveStoredAccounts(accounts.map((a) => (a.user.id === userId ? { ...a, user: updated } : a)));
    return updated;
  },

  // --- Product Change Requests (Admin Maker -> Super Admin Checker) ---
  async getChangeRequests(): Promise<ChangeRequest[]> {
    return readChangeRequests().sort((a, b) => {
      if (a.status === 'pending' && b.status !== 'pending') return -1;
      if (b.status === 'pending' && a.status !== 'pending') return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  },

  async submitChangeRequest(input: {
    action: ChangeRequestAction;
    targetProductId?: string;
    beforeData?: Product;
    afterData?: ProductPayload;
    requestedBy: ChangeRequestActor;
  }): Promise<ChangeRequest> {
    await delay(220);
    const req: ChangeRequest = {
      id: `CR-${Math.floor(10000 + Math.random() * 90000)}`,
      action: input.action,
      targetProductId: input.targetProductId,
      beforeData: input.beforeData,
      afterData: input.afterData,
      status: 'pending',
      requestedBy: input.requestedBy,
      createdAt: new Date().toISOString(),
    };
    saveChangeRequests([req, ...readChangeRequests()]);
    return req;
  },

  async approveChangeRequest(requestId: string, reviewer: ChangeRequestActor): Promise<ChangeRequest> {
    await delay(260);
    const requests = readChangeRequests();
    const req = requests.find((r) => r.id === requestId);
    if (!req) throw new Error('Change request not found');
    if (req.status !== 'pending') throw new Error('This request has already been reviewed');
    if (req.requestedBy.id === reviewer.id) {
      throw new Error('Maker cannot approve their own change request.');
    }

    // Apply approved change to live catalog
    if (req.action === 'create' && req.afterData) {
      await api.createProduct(req.afterData);
    } else if (req.action === 'update' && req.targetProductId && req.afterData) {
      await api.updateProduct(req.targetProductId, req.afterData);
    } else if (req.action === 'delete' && req.targetProductId) {
      await api.deleteProduct(req.targetProductId);
    }

    const updated: ChangeRequest = {
      ...req,
      status: 'approved',
      reviewedBy: reviewer,
      reviewedAt: new Date().toISOString(),
    };
    saveChangeRequests(requests.map((r) => (r.id === requestId ? updated : r)));
    return updated;
  },

  async rejectChangeRequest(
    requestId: string,
    reviewer: ChangeRequestActor,
    reason: string
  ): Promise<ChangeRequest> {
    await delay(220);
    const requests = readChangeRequests();
    const req = requests.find((r) => r.id === requestId);
    if (!req) throw new Error('Change request not found');
    if (req.status !== 'pending') throw new Error('This request has already been reviewed');

    const updated: ChangeRequest = {
      ...req,
      status: 'rejected',
      reviewedBy: reviewer,
      rejectionReason: reason.trim() || 'Rejected by Super Admin.',
      reviewedAt: new Date().toISOString(),
    };
    saveChangeRequests(requests.map((r) => (r.id === requestId ? updated : r)));
    return updated;
  },
};
