export { CategoryPills } from './components/CategoryPills';
export { ProductCard } from './components/ProductCard';
export { ProductReviews } from './components/ProductReviews';
export { QuantityStepper } from './components/QuantityStepper';
export { CATEGORIES, PRODUCTS } from './api/catalog';
export {
  productQueryKeys,
  useCategories,
  useProducts,
  useProduct,
  useRelatedProducts,
  useReviews,
  useAddReview,
  useCreateProduct,
  useUpdateProduct,
  useDeleteProduct,
} from './hooks/useProducts';
export type {
  Category,
  CategoryId,
  Product,
  ProductFilters,
  ProductPayload,
  ProductReview,
  SortOption,
} from './types';
