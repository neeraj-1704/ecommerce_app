import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import type { Order, Product, ProductFilters, ProductReview } from '../types';

export const queryKeys = {
  categories: ['categories'] as const,
  products: (filters: ProductFilters) => ['products', filters] as const,
  product: (id: string) => ['product', id] as const,
  related: (productId: string) => ['related', productId] as const,
  orders: (userId: string) => ['orders', userId] as const,
  reviews: (productId: string) => ['reviews', productId] as const,
  users: ['users'] as const,
  changeRequests: ['changeRequests'] as const,
};

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: api.getCategories,
    staleTime: Infinity,
  });
}

export function useProducts(filters: ProductFilters = {}) {
  return useQuery({
    queryKey: queryKeys.products(filters),
    queryFn: () => api.getProducts(filters),
  });
}

export function useProduct(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.product(id ?? ''),
    queryFn: () => api.getProductById(id ?? ''),
    enabled: Boolean(id),
  });
}

export function useRelatedProducts(product: Product | null | undefined) {
  return useQuery({
    queryKey: queryKeys.related(product?.id ?? ''),
    queryFn: () => api.getRelatedProducts(product!),
    enabled: Boolean(product),
  });
}

export function useOrders(userId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.orders(userId ?? ''),
    queryFn: () => api.getOrders(userId ?? ''),
    enabled: Boolean(userId),
  });
}

export function useCreateOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Omit<Order, 'id' | 'createdAt' | 'status'>) => api.createOrder(payload),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: queryKeys.orders(created.userId) });
    },
  });
}

export function useReviews(productId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.reviews(productId ?? ''),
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
      qc.invalidateQueries({ queryKey: queryKeys.reviews(created.productId) });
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
      qc.invalidateQueries({ queryKey: queryKeys.product(updated.id) });
      qc.invalidateQueries({ queryKey: queryKeys.product(updated.slug) });
    },
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.deleteProduct,
    // Optimistic UI update: remove from cache BEFORE the API confirms
    onMutate: async (productId: string) => {
      await qc.cancelQueries({ queryKey: ['products'] });

      const previousQueries = qc.getQueriesData<Product[]>({ queryKey: ['products'] });

      qc.setQueriesData<Product[]>({ queryKey: ['products'] }, (old) =>
        old ? old.filter((product) => product.id !== productId) : old
      );

      return { previousQueries };
    },
    // Roll back cache if the API call fails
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

// --- User Approval Hooks ---
export function useUsers() {
  return useQuery({
    queryKey: queryKeys.users,
    queryFn: api.getUsers,
  });
}

export function useApproveUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.approveUser,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.users });
    },
  });
}

export function useRejectUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, reason }: { userId: string; reason: string }) =>
      api.rejectUser(userId, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.users });
    },
  });
}

// --- Product Maker-Checker Hooks ---
export function useChangeRequests() {
  return useQuery({
    queryKey: queryKeys.changeRequests,
    queryFn: api.getChangeRequests,
  });
}

export function useSubmitChangeRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.submitChangeRequest,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.changeRequests });
    },
  });
}

export function useApproveChangeRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      requestId,
      reviewer,
    }: {
      requestId: string;
      reviewer: Parameters<typeof api.approveChangeRequest>[1];
    }) => api.approveChangeRequest(requestId, reviewer),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.changeRequests });
      qc.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useRejectChangeRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      requestId,
      reviewer,
      reason,
    }: {
      requestId: string;
      reviewer: Parameters<typeof api.rejectChangeRequest>[1];
      reason: string;
    }) => api.rejectChangeRequest(requestId, reviewer, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.changeRequests });
    },
  });
}
