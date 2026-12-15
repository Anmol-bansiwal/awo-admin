import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '../../../api/apiUtils';
import { complaintsApi } from '../complaints.api';
import type { SettleComplaintPayload } from '../complaints.types';
import {
  LEVEL_PROPOSALS_QUERY_KEY,
  LEVEL_PROPOSALS_SUMMARY_QUERY_KEY,
  PROVIDERS_QUERY_KEY,
} from '../../providers/hooks/useProviders';

export const COMPLAINTS_QUERY_KEY = ['customer-complaints'];
export const OPEN_COMPLAINTS_BADGE_QUERY_KEY = [...COMPLAINTS_QUERY_KEY, 'open-count'];

/**
 * Fetches paginated customer job complaints (`GET /api/v1/admin/complaints`).
 */
export const useComplaintsQuery = (page = 1, pageSize = 20, status?: string) => {
  return useQuery({
    queryKey: [...COMPLAINTS_QUERY_KEY, { page, pageSize, status: status || 'all' }],
    queryFn: () => complaintsApi.getComplaints(page, pageSize, status),
    retry: (failureCount, err) => {
      if (err instanceof ApiError && (err.status === 404 || err.status === 401 || err.status === 403)) {
        return false;
      }
      return failureCount < 2;
    },
  });
};

/**
 * Fetches open complaints total count (`status=open&page_size=1`) for the sidebar menu badge.
 */
export const useOpenComplaintsCountQuery = () => {
  return useQuery({
    queryKey: OPEN_COMPLAINTS_BADGE_QUERY_KEY,
    queryFn: async () => {
      try {
        return await complaintsApi.getOpenComplaintsCount();
      } catch (err) {
        // Avoid noisy badge failures when running against an older backend build without this endpoint
        if (err instanceof ApiError && err.status === 404) {
          return 0;
        }
        throw err;
      }
    },
    refetchInterval: 3 * 60 * 1000,
    staleTime: 60 * 1000,
    retry: (failureCount, err) => {
      if (err instanceof ApiError && (err.status === 404 || err.status === 401 || err.status === 403)) {
        return false;
      }
      return failureCount < 1;
    },
  });
};

/**
 * Settles an open customer complaint (`POST /api/v1/admin/complaints/:id/settle`).
 * Also refreshes poor-workmanship cases and pending level proposals/alerts when applicable.
 */
export const useSettleComplaintMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; providerId?: string | null; payload: SettleComplaintPayload }) =>
      complaintsApi.settleComplaint(id, payload),
    onSuccess: (_settled, { providerId, payload }) => {
      queryClient.invalidateQueries({ queryKey: COMPLAINTS_QUERY_KEY });

      if (payload.responsible === 'provider') {
        queryClient.invalidateQueries({ queryKey: LEVEL_PROPOSALS_QUERY_KEY });
        queryClient.invalidateQueries({ queryKey: LEVEL_PROPOSALS_SUMMARY_QUERY_KEY });
        if (providerId) {
          queryClient.invalidateQueries({
            queryKey: [...PROVIDERS_QUERY_KEY, 'workmanship-cases', providerId],
          });
        }
      }
    },
  });
};
