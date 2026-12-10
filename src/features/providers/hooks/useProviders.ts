import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { providerApi } from '../../../api/providerApi';
import type {
  ApproveKycPayload,
  ApproveProposalPayload,
  ChangeProviderLevelPayload,
  KycRejectPayload,
  LevelProposal,
  Provider,
  RejectProposalPayload,
  UpdateClassificationPayload,
} from '../providers.types';

/**
 * Root cache key for provider-related queries in TanStack Query.
 */
export const PROVIDERS_QUERY_KEY = ['providers'];

/**
 * Cache key for Talent level promotion proposals.
 */
export const LEVEL_PROPOSALS_QUERY_KEY = [...PROVIDERS_QUERY_KEY, 'level-proposals'];

/**
 * Hook to fetch paginated provider accounts with optional search query and status filtering.
 * 
 * @param page - Current page index (1-based, default: 1).
 * @param pageSize - Number of items per page (default: 20, max: 100).
 * @param q - Search query string (searches name, email and phone).
 * @param status - Optional status filter ('active' | 'suspended').
 * @param level - Optional Talent level filter ('verified' | 'confirmed' | 'expert').
 * @returns React Query result with provider list and pagination metadata.
 */
export const useProvidersQuery = (
  page = 1,
  pageSize = 20,
  q?: string,
  status?: string,
  level?: string
) => {
  return useQuery({
    queryKey: [...PROVIDERS_QUERY_KEY, page, pageSize, q || '', status || 'all', level || 'all'],
    queryFn: () => providerApi.getProviders(page, pageSize, q, status, level),
  });
};

/**
 * Hook to fetch complete profile details for a specific provider by their unique ID.
 * 
 * @param id - Provider ID string.
 * @returns React Query result containing provider detail data.
 */
export const useProviderDetailsQuery = (id: string) => {
  return useQuery({
    queryKey: [...PROVIDERS_QUERY_KEY, 'details', id],
    queryFn: () => providerApi.getProviderById(id),
    enabled: Boolean(id),
  });
};

/**
 * Hook to fetch complete Didit KYC session and verification data for a specific provider.
 * 
 * @param id - Provider ID string.
 * @returns React Query result containing Didit KYC verification data.
 */
export const useProviderKycQuery = (id: string) => {
  return useQuery({
    queryKey: [...PROVIDERS_QUERY_KEY, 'kyc', id],
    queryFn: () => providerApi.getProviderKyc(id),
    enabled: Boolean(id),
  });
};

/**
 * Mutation hook to suspend an active provider account.
 * - Calls POST /api/v1/admin/providers/:id/suspend
 * 
 * @returns Mutation object accepting `id: string`.
 */
export const useSuspendProviderMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => providerApi.suspendProvider(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: PROVIDERS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: [...PROVIDERS_QUERY_KEY, 'details', id] });
    },
  });
};

/**
 * Mutation hook to reactivate a suspended provider account.
 * - Calls POST /api/v1/admin/providers/:id/reactivate
 * 
 * @returns Mutation object accepting `id: string`.
 */
export const useReactivateProviderMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => providerApi.reactivateProvider(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: PROVIDERS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: [...PROVIDERS_QUERY_KEY, 'details', id] });
    },
  });
};

/**
 * Mutation hook to approve a provider's KYC documents and verification status.
 * - Calls POST /api/v1/admin/providers/:id/kyc/approve
 * Allowed when kyc_status is pending_admin_approval or in_review.
 *
 * @returns Mutation object accepting provider `id` or `{ id, level }`.
 */
export const useApproveKycMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: string | ({ id: string } & ApproveKycPayload)) => {
      if (typeof input === 'string') {
        return providerApi.approveKyc(input);
      }
      const { id, level, category_id, years_in_trade } = input;
      return providerApi.approveKyc(id, { level, category_id, years_in_trade });
    },
    onSuccess: (updatedProvider, input) => {
      const id = typeof input === 'string' ? input : input.id;
      if (updatedProvider && typeof updatedProvider === 'object' && 'id' in updatedProvider) {
        queryClient.setQueryData([...PROVIDERS_QUERY_KEY, 'details', id], updatedProvider);
      } else {
        queryClient.invalidateQueries({ queryKey: [...PROVIDERS_QUERY_KEY, 'details', id] });
      }
      queryClient.invalidateQueries({
        predicate: (query) =>
          Array.isArray(query.queryKey) &&
          query.queryKey[0] === PROVIDERS_QUERY_KEY[0] &&
          typeof query.queryKey[1] === 'number',
      });
      queryClient.invalidateQueries({ queryKey: [...PROVIDERS_QUERY_KEY, 'kyc', id] });
    },
  });
};

/**
 * Fetches pending Talent level proposals from GET /api/v1/admin/providers/level-proposals.
 * Results preserve the backend-provided sort order.
 */
export const useLevelProposalsQuery = () => {
  return useQuery({
    queryKey: LEVEL_PROPOSALS_QUERY_KEY,
    queryFn: () => providerApi.getLevelProposals(),
  });
};

function syncProviderDetailAndLists(
  queryClient: ReturnType<typeof useQueryClient>,
  id: string,
  updatedProvider: Provider
) {
  if (updatedProvider && typeof updatedProvider === 'object' && 'id' in updatedProvider) {
    queryClient.setQueryData([...PROVIDERS_QUERY_KEY, 'details', id], updatedProvider);
  } else {
    queryClient.invalidateQueries({ queryKey: [...PROVIDERS_QUERY_KEY, 'details', id] });
  }

  queryClient.invalidateQueries({
    predicate: (query) =>
      Array.isArray(query.queryKey) &&
      query.queryKey[0] === PROVIDERS_QUERY_KEY[0] &&
      typeof query.queryKey[1] === 'number',
  });
}

/**
 * Mutation hook to promote or demote an approved provider's Talent level.
 * Replaces local detail state with the returned Talent detail without refetching it,
 * removes any closed proposal for this provider from the cached list, and invalidates paginated lists.
 */
export const useChangeProviderLevelMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ChangeProviderLevelPayload }) =>
      providerApi.changeProviderLevel(id, payload),
    onSuccess: (updatedProvider, { id }) => {
      try {
        syncProviderDetailAndLists(queryClient, id, updatedProvider);

        // Backend closes any pending proposal for this provider automatically
        queryClient.setQueryData<LevelProposal[] | undefined>(
          LEVEL_PROPOSALS_QUERY_KEY,
          (oldProposals) =>
            Array.isArray(oldProposals)
              ? oldProposals.filter((item) => item.provider_id !== id && item.id !== id)
              : oldProposals
        );
      } catch (cacheErr) {
        // Never turn a cache sync edge case into a failed mutation after backend returned 200
        console.error('Failed to sync provider level query cache:', cacheErr);
      }
    },
  });
};

/**
 * Mutation hook to set or update an approved provider's trade (`category_id`) and `years_in_trade`.
 * Replaces local detail state directly with the returned Talent detail.
 */
export const useUpdateClassificationMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateClassificationPayload }) =>
      providerApi.updateClassification(id, payload),
    onSuccess: (updatedProvider, { id }) => {
      try {
        syncProviderDetailAndLists(queryClient, id, updatedProvider);
      } catch (cacheErr) {
        console.error('Failed to sync provider classification cache:', cacheErr);
      }
    },
  });
};

/**
 * Approves a pending level proposal and replaces `LEVEL_PROPOSALS_QUERY_KEY` with the updated list.
 */
export const useApproveLevelProposalMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      proposalId,
      payload,
    }: {
      proposalId: string;
      providerId?: string;
      payload?: ApproveProposalPayload;
    }) => providerApi.approveLevelProposal(proposalId, payload),
    onSuccess: (updatedProposals, { providerId }) => {
      try {
        if (Array.isArray(updatedProposals)) {
          queryClient.setQueryData(LEVEL_PROPOSALS_QUERY_KEY, updatedProposals);
        }
        if (providerId) {
          queryClient.invalidateQueries({ queryKey: [...PROVIDERS_QUERY_KEY, 'details', providerId] });
        }
        queryClient.invalidateQueries({
          predicate: (query) =>
            Array.isArray(query.queryKey) &&
            query.queryKey[0] === PROVIDERS_QUERY_KEY[0] &&
            typeof query.queryKey[1] === 'number',
        });
      } catch (cacheErr) {
        console.error('Failed to sync approved proposal cache:', cacheErr);
      }
    },
  });
};

/**
 * Rejects a pending level proposal and replaces `LEVEL_PROPOSALS_QUERY_KEY` with the updated list.
 */
export const useRejectLevelProposalMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      proposalId,
      payload,
    }: {
      proposalId: string;
      payload: RejectProposalPayload;
    }) => providerApi.rejectLevelProposal(proposalId, payload),
    onSuccess: (updatedProposals) => {
      try {
        if (Array.isArray(updatedProposals)) {
          queryClient.setQueryData(LEVEL_PROPOSALS_QUERY_KEY, updatedProposals);
        }
      } catch (cacheErr) {
        console.error('Failed to sync rejected proposal cache:', cacheErr);
      }
    },
  });
};

/**
 * Mutation hook to reject a provider's KYC submission with a reason code and optional note.
 * - Calls POST /api/v1/admin/providers/:id/kyc/reject
 * 
 * @returns Mutation object accepting `{ id: string; payload: KycRejectPayload }`.
 */
export const useRejectKycMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: KycRejectPayload }) =>
      providerApi.rejectKyc(id, payload),
    onSuccess: (_data, { id }) => {
      queryClient.invalidateQueries({ queryKey: PROVIDERS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: [...PROVIDERS_QUERY_KEY, 'details', id] });
      queryClient.invalidateQueries({ queryKey: [...PROVIDERS_QUERY_KEY, 'kyc', id] });
    },
  });
};

/**
 * Mutation hook to ask the provider to redo failed KYC steps (resubmit).
 * - Calls POST /api/v1/admin/providers/:id/kyc/resubmit
 * 
 * @returns Mutation object accepting `id: string`.
 */
export const useResubmitKycMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => providerApi.resubmitKyc(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: PROVIDERS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: [...PROVIDERS_QUERY_KEY, 'details', id] });
      queryClient.invalidateQueries({ queryKey: [...PROVIDERS_QUERY_KEY, 'kyc', id] });
    },
  });
};

/**
 * Mutation hook to reset provider KYC attempts back to 3 and clear previous decision.
 * - Calls POST /api/v1/admin/providers/:id/kyc/reset-attempts
 * 
 * @returns Mutation object accepting `id: string`.
 */
export const useResetKycAttemptsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => providerApi.resetKycAttempts(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: PROVIDERS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: [...PROVIDERS_QUERY_KEY, 'details', id] });
      queryClient.invalidateQueries({ queryKey: [...PROVIDERS_QUERY_KEY, 'kyc', id] });
    },
  });
};
