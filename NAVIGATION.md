# FreshCart Navigation Guide

This document explains how routing, layouts, route guards, navigation menus, and programmatic redirects work in FreshCart.

Primary source files:
- [`src/app/router.tsx`](./src/app/router.tsx)
- [`src/layouts/MainLayout.tsx`](./src/layouts/MainLayout.tsx)
- [`src/layouts/Header.tsx`](./src/layouts/Header.tsx)
- [`src/layouts/Footer.tsx`](./src/layouts/Footer.tsx)
- [`src/features/auth/components/ProtectedRoute.tsx`](./src/features/auth/components/ProtectedRoute.tsx)
- [`src/features/auth/components/AdminRoute.tsx`](./src/features/auth/components/AdminRoute.tsx)

---

## 1. Navigation Architecture

All routes live inside `<BrowserRouter>` → `<Suspense fallback={<PageLoader />}>` → `<MainLayout />`.

Only `HomePage` is eagerly loaded for fast initial paint; all other pages are code-split using `React.lazy()`.

```mermaid
flowchart TD
    Root["BrowserRouter + Suspense"] --> Layout["MainLayout (Header, Outlet, Footer, CartDrawer, AIAssistantWidget)"]
    Layout --> Public["Public Routes"]
    Layout --> Protected["ProtectedRoute (requires login)"]
    Layout --> Admin["AdminRoute (requires admin / super_admin)"]
    Layout --> Fallback["* -> NotFoundPage"]

    Public --> Home["/ (HomePage - eager)"]
    Public --> Products["/products (ProductsPage)"]
    Public --> Detail["/products/:productId (ProductDetailPage)"]
    Public --> Wishlist["/wishlist (WishlistPage)"]
    Public --> Cart["/cart (CartPage)"]
    Public --> Login["/login (LoginPage)"]
    Public --> Register["/register (RegisterPage)"]

    Protected --> Checkout["/checkout (CheckoutPage)"]
    Protected --> Orders["/orders (OrdersPage)"]

    Admin --> AdminPage["/admin (AdminPage)"]
```

---

## 2. Complete Route Table

| Path | Component | Access | Loading | Notes |
|---|---|---|---|---|
| `/` | [`HomePage.tsx`](./src/pages/HomePage.tsx) | Public | Eager | Instant first paint |
| `/products` | [`ProductsPage.tsx`](./src/pages/ProductsPage.tsx) | Public | Lazy | Supports `?q=`, `?category=`, `?organic=true`, `?sort=discount` |
| `/products/:productId` | [`ProductDetailPage.tsx`](./src/pages/ProductDetailPage.tsx) | Public | Lazy | Cards and cart link here using `product.slug` |
| `/wishlist` | [`WishlistPage.tsx`](./src/pages/WishlistPage.tsx) | Public | Lazy | Displays saved wishlist items |
| `/cart` | [`CartPage.tsx`](./src/pages/CartPage.tsx) | Public | Lazy | Full cart view; proceeds to `/checkout` |
| `/login` | [`LoginPage.tsx`](./src/pages/LoginPage.tsx) | Public | Lazy | Reads `location.state.from` to redirect back after login |
| `/register` | [`RegisterPage.tsx`](./src/pages/RegisterPage.tsx) | Public | Lazy | Links to `/login`; redirects to `/` on success |
| `/checkout` | [`CheckoutPage.tsx`](./src/pages/CheckoutPage.tsx) | Auth required | Lazy | Guarded by `ProtectedRoute`; redirects to `/orders` after order |
| `/orders` | [`OrdersPage.tsx`](./src/pages/OrdersPage.tsx) | Auth required | Lazy | Guarded by `ProtectedRoute` |
| `/admin` | [`AdminPage.tsx`](./src/pages/AdminPage.tsx) | Admin only | Lazy | Guarded by `AdminRoute` (`admin` or `super_admin`) |
| `*` | [`NotFoundPage.tsx`](./src/pages/NotFoundPage.tsx) | Public | Lazy | Catch-all 404 with link back to `/` |

---

## 3. Route Guards & Access Control

### `ProtectedRoute`
Source: [`src/features/auth/components/ProtectedRoute.tsx`](./src/features/auth/components/ProtectedRoute.tsx)

- Checks `useAuth().isAuthenticated`.
- If logged out, redirects to `/login` and saves the intended URL:
  ```tsx
  <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />
  ```
- Otherwise renders `<Outlet />`.

### `AdminRoute`
Source: [`src/features/auth/components/AdminRoute.tsx`](./src/features/auth/components/AdminRoute.tsx)

- Checks `isAuthenticated` and `isAdmin`.
- If logged out → redirects to `/login` (preserving `state.from`).
- If logged in but not an admin → renders an inline **403 • Forbidden** screen with a **Back to Store** button (`/`).
- If admin → renders `<Outlet />`.

---

## 4. Global Navigation Surfaces

### `MainLayout`
Source: [`src/layouts/MainLayout.tsx`](./src/layouts/MainLayout.tsx)

Persistent shell around `<Outlet />`:
- `Header` and `Footer`
- `ErrorBoundary` wrapping only `<Outlet />` (so a page error does not break navigation)
- Global overlays: `CartDrawer`, `LoginPromptToast`, `AIAssistantWidget`

### `Header`
Source: [`src/layouts/Header.tsx`](./src/layouts/Header.tsx)

- **Brand logo:** `/`
- **Search bar:** submits to `/products?q=<encoded>` (or `/products` if empty)
- **Desktop nav (`NavLink`):** `Shop All` (`/products`), `Organic` (`/products?organic=true`), `Orders` (`/orders`)
- **Right actions:** Wishlist (`/wishlist`), `ThemeToggle`, `LanguageSwitcher`, Cart button (opens `CartDrawer`)
- **Account menu (authenticated):**
  - `My Orders` (`/orders`)
  - `Admin Dashboard` (`/admin`, shown only if `isAdmin`)
  - `Sign out` (calls `logout()` and navigates to `/`)
- **Guest button:** `Sign in` (`/login`)

### `Footer`
Source: [`src/layouts/Footer.tsx`](./src/layouts/Footer.tsx)

- **Shop Categories:** `/products?category=fruits-veg`, `dairy-eggs`, `bakery`, `pantry`
- **Customer Care:** `/orders`, `/wishlist`, `/cart`, `/login`

### Other Navigation Triggers
- **`CartDrawer`** ([`src/features/cart/components/CartDrawer.tsx`](./src/features/cart/components/CartDrawer.tsx)): navigates to `/products` (empty state), `/products/${product.slug}` (item links), `/cart`, and `/checkout`.
- **`AIAssistantWidget`** ([`src/components/ai/AIAssistantWidget.tsx`](./src/components/ai/AIAssistantWidget.tsx)): uses `useNavigate()` to jump to suggested `action.to` routes.
- **`LoginPromptToast`** ([`src/features/auth/components/LoginPromptToast.tsx`](./src/features/auth/components/LoginPromptToast.tsx)): links guests to `/register`.

---

## 5. Programmatic Redirects Summary

| Trigger | Destination | `replace`? | Source |
|---|---|---|---|
| Submit search in header | `/products?q=...` or `/products` | No | [`Header.tsx`](./src/layouts/Header.tsx) |
| Sign out | `/` | No | [`Header.tsx`](./src/layouts/Header.tsx) |
| Successful login | `location.state.from` (fallback `/`) | Yes | [`LoginPage.tsx`](./src/pages/LoginPage.tsx) |
| Successful registration | `/` | Yes | [`RegisterPage.tsx`](./src/pages/RegisterPage.tsx) |
| Proceed to checkout | `/checkout` | No | [`CartPage.tsx`](./src/pages/CartPage.tsx), [`CartDrawer.tsx`](./src/features/cart/components/CartDrawer.tsx) |
| Order placed | `/orders` | Yes | [`CheckoutPage.tsx`](./src/pages/CheckoutPage.tsx) |
| Unauthenticated on guarded route | `/login` (with `state.from`) | Yes | [`ProtectedRoute.tsx`](./src/features/auth/components/ProtectedRoute.tsx), [`AdminRoute.tsx`](./src/features/auth/components/AdminRoute.tsx) |
