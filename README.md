# FreshCart — Groceries & Daily Essentials E-Commerce Store

A production-style frontend e-commerce app built from scratch following the roadmap in [`../Readme.md`](../Readme.md).

## Tech Stack
- **React 19 + TypeScript (Strict Mode)** bundled with **Vite**
- **Tailwind CSS v4** for styling & design tokens
- **React Router v7** for nested layouts, URL-synced search/filters, protected routes, and lazy-loaded route chunks
- **TanStack Query v5** for async server-state caching, loading skeletons, and mutations
- **React Context API** (`AuthContext`, `ToastContext`) for low-frequency shared session & UI state
- **Zustand v5** (with `persist` middleware) for high-frequency client state (`useCartStore`, `useWishlistStore`)
- **React Hook Form + Zod** for type-safe form handling & validation (login, register, promo codes, checkout)
- **Error Boundary** for graceful render error recovery

## Getting Started

```bash
cd freshcart
npm install
npm run dev
```

## Demo Credentials & Promo Codes
- **Email:** `demo@freshcart.com`
- **Password:** `password123`
- **Promo codes:** `FRESH10` (10% off orders $20+), `SAVE20` (20% off orders $50+)

## Folder Structure
```
src/
  api/          # Simulated REST API client with realistic latency
  components/
    layout/     # Header, Footer, CartDrawer, ProtectedRoute, RootLayout
    product/    # ProductCard, CategoryPills, QuantityStepper
    ui/         # Button, Input, Badge, Skeleton, EmptyState, ErrorBoundary
  context/      # AuthContext, ToastContext
  data/         # Grocery & daily essentials catalog (26 items, 8 categories)
  hooks/        # TanStack Query hooks & useDebounce
  lib/          # queryClient, validators (Zod), currency/date utils
  pages/        # Home, Products, ProductDetail, Cart, Checkout, Orders, Login, Register
  store/        # Zustand persisted stores (cart, wishlist)
  types/        # Shared TypeScript interfaces
```
