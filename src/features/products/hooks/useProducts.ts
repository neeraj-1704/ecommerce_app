import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/apiClient';
import type { Product, ProductFilters, ProductReview } from '@/types';

export const productQueryKeys = {
  categories: ['categories'] as const,
  products: (filters: ProductFilters) => ['products', filters] as const,
  product: (id: string) => ['product', id] as const,
  related: (productId: string) => ['related', productId] as const,
  reviews: (productId: string) => ['reviews', productId] as const,
};

export function useCategories() {
  return useQuery({
    queryKey: productQueryKeys.categories,
    queryFn: api.getCategories,
    staleTime: Infinity,
  });
}

export function useProducts(filters: ProductFilters = {}) {
  return useQuery({
    queryKey: productQueryKeys.products(filters),
    queryFn: () => api.getProducts(filters),
  });
}

export function useProduct(id: string | undefined) {
  return useQuery({
    queryKey: productQueryKeys.product(id ?? ''),
    queryFn: () => api.getProductById(id ?? ''),
    enabled: Boolean(id),
  });
}

export function useRelatedProducts(product: Product | null | undefined) {
  return useQuery({
    queryKey: productQueryKeys.related(product?.id ?? ''),
    queryFn: () => api.getRelatedProducts(product!),
    enabled: Boolean(product),
  });
}

export function useReviews(productId: string | undefined) {
  return useQuery({
    queryKey: productQueryKeys.reviews(productId ?? ''),
    queryFn: () => api.getReviews(productId ?? ''),
    enabled: Boolean(productId),
  });
}

export function useAddReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Omit<ProductReview, 'id' | 'createdAt' | 'verifiedPurchase'>) =>
      api.addReview(payload),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: productQueryKeys.reviews(created.productId) });
    },
  });
}

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.createProduct,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useUpdateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Parameters<typeof api.updateProduct>[1] }) =>
      api.updateProduct(id, patch),
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: productQueryKeys.product(updated.id) });
      qc.invalidateQueries({ queryKey: productQueryKeys.product(updated.slug) });
    },
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.deleteProduct,
    onMutate: async (productId: string) => {
      await qc.cancelQueries({ queryKey: ['products'] });
      const previousQueries = qc.getQueriesData<Product[]>({ queryKey: ['products'] });
      qc.setQueriesData<Product[]>({ queryKey: ['products'] }, (old) =>
        old ? old.filter((product) => product.id !== productId) : old
      );
      return { previousQueries };
    },
    onError: (_error, _productId, context) => {
      if (context?.previousQueries) {
        for (const [key, data] of context.previousQueries) {
          qc.setQueryData(key, data);
        }
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['products'] });
    },
  });
}
