import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/apiClient';

export const adminQueryKeys = {
  users: ['users'] as const,
  changeRequests: ['changeRequests'] as const,
};

export function useUsers() {
  return useQuery({
    queryKey: adminQueryKeys.users,
    queryFn: api.getUsers,
  });
}

export function useApproveUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.approveUser,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminQueryKeys.users });
    },
  });
}

export function useRejectUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, reason }: { userId: string; reason: string }) =>
      api.rejectUser(userId, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminQueryKeys.users });
    },
  });
}

export function useChangeRequests() {
  return useQuery({
    queryKey: adminQueryKeys.changeRequests,
    queryFn: api.getChangeRequests,
  });
}

export function useSubmitChangeRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.submitChangeRequest,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminQueryKeys.changeRequests });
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
      qc.invalidateQueries({ queryKey: adminQueryKeys.changeRequests });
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
      qc.invalidateQueries({ queryKey: adminQueryKeys.changeRequests });
    },
  });
}
