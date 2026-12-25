export type CategoryId =
  | 'fruits-veg'
  | 'dairy-eggs'
  | 'bakery'
  | 'pantry'
  | 'beverages'
  | 'snacks'
  | 'household'
  | 'personal-care';

export interface Category {
  id: CategoryId;
  name: string;
  description: string;
  icon: string;
  accent: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  brand: string;
  category: CategoryId;
  price: number;
  originalPrice?: number;
  unit: string;
  image: string;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  stockCount: number;
  isOrganic?: boolean;
  isFeatured?: boolean;
  isBestSeller?: boolean;
  badge?: string;
  description: string;
  highlights: string[];
  nutrition?: Record<string, string>;
}

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating' | 'discount';

export interface ProductFilters {
  query?: string;
  category?: CategoryId | 'all';
  sort?: SortOption;
  organicOnly?: boolean;
  inStockOnly?: boolean;
  minPrice?: number;
  maxPrice?: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type UserRole = 'customer' | 'admin' | 'super_admin';
export type AccountStatus = 'pending' | 'approved' | 'rejected';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatarInitials: string;
  memberSince: string;
  role: UserRole;
  status: AccountStatus;
  rejectionReason?: string;
}

export interface ProductPayload {
  name: string;
  brand: string;
  category: CategoryId;
  price: number;
  originalPrice?: number;
  unit: string;
  image: string;
  stockCount: number;
  description: string;
  isOrganic?: boolean;
  isFeatured?: boolean;
}

export type ChangeRequestStatus = 'pending' | 'approved' | 'rejected';
export type ChangeRequestAction = 'create' | 'update' | 'delete';

export interface ChangeRequestActor {
  id: string;
  name: string;
  email: string;
}

export interface ChangeRequest {
  id: string;
  action: ChangeRequestAction;
  targetProductId?: string;
  beforeData?: Product;
  afterData?: ProductPayload;
  status: ChangeRequestStatus;
  requestedBy: ChangeRequestActor;
  reviewedBy?: ChangeRequestActor;
  rejectionReason?: string;
  createdAt: string;
  reviewedAt?: string;
}

export type PaymentMethod = 'card' | 'upi' | 'cod';
export type DeliverySlot = 'express-30m' | 'today-evening' | 'tomorrow-morning' | 'tomorrow-evening';

export interface ShippingAddress {
  fullName: string;
  phone: string;
  street: string;
  apartment?: string;
  city: string;
  postalCode: string;
}

export interface Order {
  id: string;
  userId: string;
  createdAt: string;
  status: 'Confirmed' | 'Packing' | 'Out for delivery' | 'Delivered';
  items: CartItem[];
  address: ShippingAddress;
  deliverySlot: DeliverySlot;
  paymentMethod: PaymentMethod;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  promoCode?: string;
}

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'error' | 'info' | 'warning';
  action?: ToastAction;
  durationMs?: number;
}

export interface ProductReview {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  createdAt: string;
  verifiedPurchase?: boolean;
}
