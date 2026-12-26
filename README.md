# FreshCart — Groceries & Daily Essentials E-Commerce Store

A production-style React 19 + TypeScript (strict) e-commerce application built with Vite, Tailwind CSS v4, React Router v7, TanStack Query v5, Zustand v5, React Hook Form + Zod, Leaflet, Recharts, TanStack Table v8, react-i18next, and a RAG-powered AI Shopping Agent.

## Key Features
- **100-Product Catalog & Discovery:** 8 categories, URL-synced search/filter/sort, debounced search, price presets, `IntersectionObserver` infinite scroll, and product detail pages with customer reviews & ratings.
- **Cart, Wishlist & Checkout:** Persisted Zustand cart (promo codes `FRESH10`/`SAVE20`, $35 free-delivery meter), slide-over cart drawer, dedicated `/wishlist` page, Zod-validated checkout, and sandbox **Stripe/Razorpay** test-mode payment modal.
- **Auth & Hidden RBAC:** Instant signup/login with centered drop-down login toaster, toast feedback on all states, protected `/checkout` & `/orders`, and hidden Admin/Super Admin roles (zero public Admin exposure).
- **Admin Dashboard + Maker–Checker (`/admin`):** Clean modular tabs with `@tanstack/react-table` v8 sortable table, **Recharts** analytics charts, **drag-and-drop file upload with live preview**, **optimistic delete with rollback & Undo toast**, and Admin → Super Admin approval queue.
- **Live Delivery Tracking Map (`/orders`):** Real interactive **Leaflet + OpenStreetMap** map showing FreshCart Store, animated Delivery Partner, and Customer GPS pin with ETA & distance.
- **RAG AI Shopping Agent (`FreshAI`):** Draggable floating chat widget backed by a hybrid TF-IDF/cosine similarity retriever over live products & store policies, supporting cart actions, meal bundles, and optional `VITE_AI_API_URL` backend LLM delegation.
- **Theme, i18n & Quality:** Auto dark mode at 7:00 PM (with one-click override), English/Hindi (`react-i18next`), `ErrorBoundary` + Sentry-ready error logger, input sanitization, `prefers-reduced-motion`, route-level code splitting, and **Vitest + React Testing Library** tests.

## Getting Started
```powershell
npm install
npm run dev      # start dev server
npm test         # run unit & component tests
npm run build    # strict TypeScript check + production build
```

## Demo Accounts
- **Customer:** `demo@freshcart.com` / `password123`
- **Admin (Maker):** `admin@freshcart.com` / `admin123`
- **Super Admin (Checker):** `superadmin@freshcart.com` / `super123`

## Deployment (SPA Rewrite)
Add `vercel.json` (Vercel) or `public/_redirects` (Netlify) so React Router routes resolve cleanly on refresh:
```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```
