import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/apiClient';
import type { Order } from '@/types';

export const orderQueryKeys = {
  orders: (userId: string) => ['orders', userId] as const,
};

export function useOrders(userId: string | undefined) {
  return useQuery({
    queryKey: orderQueryKeys.orders(userId ?? ''),
    queryFn: () => api.getOrders(userId ?? ''),
    enabled: Boolean(userId),
  });
}

export function useCreateOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Omit<Order, 'id' | 'createdAt' | 'status'>) => api.createOrder(payload),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: orderQueryKeys.orders(created.userId) });
    },
  });
}
