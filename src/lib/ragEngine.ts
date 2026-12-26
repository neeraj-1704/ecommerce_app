import type { Product } from '../types';

export interface KnowledgeChunk {
  id: string;
  sourceType: 'product' | 'policy';
  title: string;
  text: string;
  product?: Product;
}

export interface RetrievalResult {
  chunk: KnowledgeChunk;
  score: number;
}

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'to', 'of', 'and', 'or',
  'in', 'on', 'at', 'for', 'with', 'about', 'me', 'my', 'i', 'you', 'your', 'can',
  'could', 'would', 'should', 'do', 'does', 'did', 'have', 'has', 'had', 'some',
  'any', 'find', 'show', 'give', 'get', 'tell', 'what', 'which', 'how', 'much', 'this',
  'that', 'it', 'please', 'need', 'want', 'under', 'below', 'over', 'above', 'less',
  'more', 'than', 'cheap', 'cheaper',
]);

// Curated store policy & FAQ knowledge chunks indexed alongside live catalog products
const STORE_POLICY_CHUNKS: KnowledgeChunk[] = [
  {
    id: 'policy-delivery',
    sourceType: 'policy',
    title: 'Delivery & Shipping Policy',
    text: 'Standard delivery costs $4.99 and is FREE on all orders of $35 or more. Express 30-minute delivery is available for an extra $1.99. Slots include Express 30 mins, Today 6 PM–9 PM, Tomorrow 7 AM–10 AM, and Tomorrow 5 PM–8 PM.',
  },
  {
    id: 'policy-promos',
    sourceType: 'policy',
    title: 'Promo Codes & Discounts',
    text: 'FreshCart offers two active promo codes: FRESH10 gives 10% off orders over $20, and SAVE20 gives 20% off orders over $50. Apply promo codes inside the Cart page.',
  },
  {
    id: 'policy-payments',
    sourceType: 'policy',
    title: 'Payment Methods',
    text: 'Customers can pay via Credit/Debit Card, UPI, or Cash on Delivery (COD). Online payments in demo mode run through the sandbox test gateway with no real charge.',
  },
  {
    id: 'policy-organic',
    sourceType: 'policy',
    title: 'Organic & Freshness Guarantee',
    text: 'All organic items are clearly labeled with the Organic badge and sourced from certified farms. Every order is hand-checked before dispatch for peak freshness.',
  },
  {
    id: 'policy-tracking',
    sourceType: 'policy',
    title: 'Live Order Tracking',
    text: 'After placing an order, visit My Orders (/orders) to track it in real time from Confirmed, Packing, Out for delivery, to Delivered — complete with an interactive live delivery map and rider ETA.',
  },
  {
    id: 'policy-returns',
    sourceType: 'policy',
    title: 'Returns & Support',
    text: 'If any grocery item arrives damaged or less than fresh, you can request a quick replacement or refund from your order history page.',
  },
];

// Simple tokenizer + light stemming so "avocados" matches "avocado", "eggs" matches "egg"
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t))
    .map((t) => (t.length > 4 && t.endsWith('s') ? t.slice(0, -1) : t));
}

function buildTermFrequency(tokens: string[]): Map<string, number> {
  const tf = new Map<string, number>();
  for (const token of tokens) {
    tf.set(token, (tf.get(token) ?? 0) + 1);
  }
  return tf;
}

function cosineSimilarity(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const [term, count] of a) {
    normA += count * count;
    const bCount = b.get(term);
    if (bCount) dot += count * bCount;
  }
  for (const [, count] of b) {
    normB += count * count;
  }

  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function extractMaxPrice(query: string): number | null {
  const match = query.toLowerCase().match(/(?:under|below|less than|max|budget)\s*\$?\s*(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isFinite(value) ? value : null;
}

export function buildKnowledgeIndex(products: Product[]): KnowledgeChunk[] {
  const productChunks: KnowledgeChunk[] = products.map((p) => ({
    id: `prod-${p.id}`,
    sourceType: 'product',
    title: p.name,
    text: `${p.name} ${p.brand} ${p.category.replace('-', ' ')} ${p.description} ${p.highlights.join(' ')} ${p.isOrganic ? 'organic natural' : ''} ${p.originalPrice ? 'deal sale discount offer' : ''} ${p.inStock ? 'in stock available' : 'out of stock sold out'} $${p.price}`,
    product: p,
  }));
  return [...productChunks, ...STORE_POLICY_CHUNKS];
}

/**
 * Hybrid RAG retriever combining cosine similarity, keyword matching,
 * organic/deal boosts, and extracted price constraints.
 */
export function retrieveRelevantChunks(
  query: string,
  chunks: KnowledgeChunk[],
  topK = 5
): RetrievalResult[] {
  const qLower = query.toLowerCase();
  const qTokens = tokenize(query);
  const qVec = buildTermFrequency(qTokens);
  const maxPrice = extractMaxPrice(query);
  const wantsOrganic = qLower.includes('organic');
  const wantsDeals = /\b(deal|deals|discount|sale|offer|cheap|save)\b/.test(qLower);

  const scored: RetrievalResult[] = [];

  for (const chunk of chunks) {
    const cTokens = tokenize(chunk.text);
    const cVec = buildTermFrequency(cTokens);
    let score = cosineSimilarity(qVec, cVec);

    // Direct title substring boost
    if (qLower.includes(chunk.title.toLowerCase())) {
      score += 0.5;
    }
    for (const token of qTokens) {
      if (chunk.title.toLowerCase().includes(token)) {
        score += 0.18;
      }
    }

    if (chunk.sourceType === 'product' && chunk.product) {
      const p = chunk.product;
      if (maxPrice !== null && p.price > maxPrice) continue;
      if (wantsOrganic && p.isOrganic) score += 0.35;
      if (wantsOrganic && !p.isOrganic) score *= 0.4;
      if (wantsDeals && p.originalPrice && p.originalPrice > p.price) score += 0.4;
      if (maxPrice !== null && p.price <= maxPrice) score += 0.25;
      if (!p.inStock) score *= 0.5;
    }

    if (score > 0.08) {
      scored.push({ chunk, score: Math.min(1, Number(score.toFixed(3))) });
    }
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, topK);
}
