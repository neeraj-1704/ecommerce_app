import type { Product } from '../types';
import {
  buildKnowledgeIndex,
  extractMaxPrice,
  retrieveRelevantChunks,
  type RetrievalResult,
} from './ragEngine';
import { formatCurrency } from './utils';

export interface AgentAction {
  label: string;
  to?: string;
  type: 'navigate' | 'add_all';
  products?: Product[];
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  products?: Product[];
  sources?: RetrievalResult[];
  actions?: AgentAction[];
  timestamp: string;
}

export interface AgentContext {
  products: Product[];
  cartCount: number;
  cartSubtotal: number;
  cartTotal: number;
  promoCode: string | null;
  onAddToCart: (product: Product) => void;
  onApplyPromo: (code: string) => { ok: boolean; message: string };
  onClearCart: () => void;
}

const MEAL_BUNDLES: Array<{ keywords: string[]; label: string; searchTerms: string[] }> = [
  {
    keywords: ['pasta', 'spaghetti', 'italian', 'dinner'],
    label: 'Italian Pasta Night',
    searchTerms: ['spaghetti', 'tomato', 'olive oil', 'parmigiano'],
  },
  {
    keywords: ['breakfast', 'morning', 'smoothie'],
    label: 'Healthy Breakfast',
    searchTerms: ['eggs', 'avocado', 'sourdough', 'orange juice', 'yogurt'],
  },
  {
    keywords: ['salad', 'healthy', 'lunch'],
    label: 'Fresh Garden Salad',
    searchTerms: ['spinach', 'cherry tomatoes', 'cucumber', 'avocado', 'olive oil'],
  },
  {
    keywords: ['snack', 'movie', 'party'],
    label: 'Snack Pack',
    searchTerms: ['almonds', 'chocolate', 'chips', 'granola'],
  },
];

function findProductByKeywords(products: Product[], keyword: string): Product | undefined {
  const k = keyword.toLowerCase();
  return products.find(
    (p) =>
      p.inStock &&
      (p.name.toLowerCase().includes(k) || p.category.replace('-', ' ').includes(k))
  );
}

/**
 * FreshCart RAG AI Shopping Agent.
 * - Uses hybrid client-side retrieval (src/lib/ragEngine.ts) grounded in live products & policies.
 * - Supports tool actions: add to cart, apply promo, inspect cart, navigate, and meal bundles.
 * - Optional backend LLM hook: set VITE_AI_API_URL to delegate generation to a secure server endpoint.
 */
export async function runShoppingAgent(
  query: string,
  ctx: AgentContext
): Promise<Omit<AgentMessage, 'id' | 'timestamp'>> {
  const q = query.trim().toLowerCase();
  const index = buildKnowledgeIndex(ctx.products);
  const retrieved = retrieveRelevantChunks(query, index, 5);

  // Optional secure backend LLM endpoint (keeps secret keys strictly off the frontend)
  const aiEndpoint = import.meta.env.VITE_AI_API_URL as string | undefined;
  if (aiEndpoint) {
    try {
      const res = await fetch(aiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          context: retrieved.map((r) => ({ title: r.chunk.title, text: r.chunk.text })),
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { reply?: string };
        if (data.reply) {
          return {
            role: 'assistant',
            content: data.reply,
            products: retrieved
              .map((r) => r.chunk.product)
              .filter((p): p is Product => Boolean(p))
              .slice(0, 3),
            sources: retrieved,
          };
        }
      }
    } catch {
      // Fallback gracefully to local RAG engine if backend is unreachable
    }
  }

  // Slight natural response pause for conversational feel
  await new Promise((r) => setTimeout(r, 260));

  // Tool 1: Cart status check
  if (/\b(in my cart|my cart|my basket|cart total|checkout summary)\b/.test(q)) {
    if (ctx.cartCount === 0) {
      return {
        role: 'assistant',
        content:
          'Your basket is currently empty! Ask me for recommendations like "organic under $5" or "ingredients for pasta" and I can add items for you.',
        actions: [{ label: 'Browse Catalog', to: '/products', type: 'navigate' }],
      };
    }
    return {
      role: 'assistant',
      content: `You have **${ctx.cartCount} item${ctx.cartCount === 1 ? '' : 's'}** in your basket.\nSubtotal: **${formatCurrency(ctx.cartSubtotal)}** • Total: **${formatCurrency(ctx.cartTotal)}**${ctx.promoCode ? ` (promo \`${ctx.promoCode}\` applied)` : ''}.`,
      actions: [
        { label: 'View Cart', to: '/cart', type: 'navigate' },
        { label: 'Go to Checkout', to: '/checkout', type: 'navigate' },
      ],
    };
  }

  // Tool 2: Apply promo code
  const promoMatch = query.toUpperCase().match(/\b(FRESH10|SAVE20)\b/);
  if (promoMatch && /\b(apply|use|add|redeem)\b/.test(q)) {
    const code = promoMatch[1]!;
    const result = ctx.onApplyPromo(code);
    return {
      role: 'assistant',
      content: result.ok
        ? `Done! I applied **${code}** to your cart. ${result.message}`
        : `I tried applying **${code}**, but: ${result.message}`,
      actions: [{ label: 'Open Cart', to: '/cart', type: 'navigate' }],
    };
  }

  // Tool 3: Navigation shortcuts
  if (/\b(track|where is my order|my orders|order status|delivery map)\b/.test(q)) {
    return {
      role: 'assistant',
      content:
        'You can watch your delivery partner move live on the interactive map and check real-time status updates in **My Orders**.',
      sources: retrieved.filter((r) => r.chunk.id === 'policy-tracking'),
      actions: [{ label: 'Track My Order', to: '/orders', type: 'navigate' }],
    };
  }

  if (/\b(wishlist|saved items|favorites)\b/.test(q)) {
    return {
      role: 'assistant',
      content: 'Here is a quick link to your saved Wishlist items.',
      actions: [{ label: 'Open Wishlist', to: '/wishlist', type: 'navigate' }],
    };
  }

  // Tool 4: Add a specific product to cart directly
  if (/\b(add|put)\b/.test(q) && /\b(cart|basket)\b/.test(q)) {
    const match = retrieved.find((r) => r.chunk.product && r.chunk.product.inStock)?.chunk.product;
    if (match) {
      ctx.onAddToCart(match);
      return {
        role: 'assistant',
        content: `Added **${match.name}** (${formatCurrency(match.price)}) to your cart!`,
        products: [match],
        sources: retrieved.slice(0, 3),
        actions: [{ label: 'View Cart', to: '/cart', type: 'navigate' }],
      };
    }
  }

  // Tool 5: Meal / Recipe Bundle recommendation
  const matchedBundle = MEAL_BUNDLES.find((b) => b.keywords.some((kw) => q.includes(kw)));
  if (matchedBundle) {
    const bundleItems = matchedBundle.searchTerms
      .map((term) => findProductByKeywords(ctx.products, term))
      .filter((p): p is Product => Boolean(p));

    if (bundleItems.length > 0) {
      const bundleTotal = bundleItems.reduce((sum, p) => sum + p.price, 0);
      return {
        role: 'assistant',
        content: `Here's a curated **${matchedBundle.label}** bundle (${bundleItems.length} fresh items, **${formatCurrency(bundleTotal)}** total). You can add them one by one or add the whole bundle in one click!`,
        products: bundleItems,
        actions: [
          {
            label: `Add all ${bundleItems.length} items (${formatCurrency(bundleTotal)})`,
            type: 'add_all',
            products: bundleItems,
          },
        ],
      };
    }
  }

  // RAG Policy Answer
  const topPolicy = retrieved.find((r) => r.chunk.sourceType === 'policy');
  const productMatches = retrieved
    .map((r) => r.chunk.product)
    .filter((p): p is Product => Boolean(p))
    .slice(0, 4);

  if (topPolicy && (topPolicy.score >= 0.3 || productMatches.length === 0)) {
    return {
      role: 'assistant',
      content: `${topPolicy.chunk.text}`,
      sources: retrieved.slice(0, 3),
      actions:
        topPolicy.chunk.id === 'policy-promos'
          ? [{ label: 'Go to Cart', to: '/cart', type: 'navigate' }]
          : undefined,
    };
  }

  // RAG Product Recommendations
  if (productMatches.length > 0) {
    const maxPrice = extractMaxPrice(query);
    const intro =
      maxPrice !== null
        ? `I found **${productMatches.length} matching item${productMatches.length === 1 ? '' : 's'}** under **${formatCurrency(maxPrice)}**:`
        : `Here are the top matches from the FreshCart catalog for **"${query.trim()}"**:`;

    return {
      role: 'assistant',
      content: intro,
      products: productMatches,
      sources: retrieved.slice(0, 4),
    };
  }

  // Friendly fallback
  return {
    role: 'assistant',
    content:
      "I couldn't find an exact match for that yet. Try asking things like:\n• \"Organic items under $5\"\n• \"Ingredients for pasta\"\n• \"What promo codes do you have?\"\n• \"Add milk to cart\"",
    actions: [{ label: 'Browse All 100 Products', to: '/products', type: 'navigate' }],
  };
}
