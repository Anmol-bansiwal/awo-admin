import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { complaintsApi } from '../complaints.api';
import { MOCK_REFUND_REQUESTS, mockApproveRefund, mockRejectRefund } from '../mock/complaints.mock';
import { filterAndPaginateMockCases } from '../utils/complaintsFormatters';

export const REFUND_REQUESTS_QUERY_KEY = ['complaint-refund-requests'];

/** Fetches paginated refund request cases with mock fallback when offline. */
export const useRefundRequestsQuery = (
  page = 1,
  pageSize = 20,
  status?: string,
  search?: string
) => {
  return useQuery({
    queryKey: [...REFUND_REQUESTS_QUERY_KEY, { page, pageSize, status, search }],
    queryFn: async () => {
      try {
        const res = await complaintsApi.getRefundRequests(page, pageSize, status, search);
        if (res.data && res.data.length > 0) return res;
      } catch {
        // Fallback to local mock data in offline / dev mode
      }
      return filterAndPaginateMockCases(MOCK_REFUND_REQUESTS, page, pageSize, {
        status,
        search,
      });
    },
    staleTime: 30000,
  });
};

/** Fetches a single refund request by ID with mock fallback. */
export const useRefundRequestDetailsQuery = (id: string | null) => {
  return useQuery({
    queryKey: [...REFUND_REQUESTS_QUERY_KEY, 'detail', id],
    queryFn: async () => {
      if (!id) throw new Error('No refund request ID provided');
      try {
        const res = await complaintsApi.getRefundRequestById(id);
        if (res) return res;
      } catch {
        // Fallback to local mock item
      }
      const found = MOCK_REFUND_REQUESTS.find((r) => r.id === id);
      if (found) return found;
      throw new Error('Refund request case not found');
    },
    enabled: Boolean(id),
  });
};

/** Approves a refund claim (with mock fallback) and refreshes the refund requests list. */
export const useApproveRefundMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, notes }: { id: string; notes?: string }) => {
      try {
        const res = await complaintsApi.approveRefundRequest(id, notes);
        if (res) return res;
      } catch {
        // Fallback to mock mutation
      }
      return mockApproveRefund(id, notes);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: REFUND_REQUESTS_QUERY_KEY });
    },
  });
};

/** Rejects a refund claim (with mock fallback) and refreshes the refund requests list. */
export const useRejectRefundMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason?: string }) => {
      try {
        const res = await complaintsApi.rejectRefundRequest(id, reason);
        if (res) return res;
      } catch {
        // Fallback to mock mutation
      }
      return mockRejectRefund(id, reason);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: REFUND_REQUESTS_QUERY_KEY });
    },
  });
};
