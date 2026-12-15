import { apiFetch } from './apiUtils';
import type {
  Provider,
  ProviderListResponse,
  ProviderDetailResponse,
  ProviderKycData,
  ProviderKycDetailResponse,
  KycRejectPayload,
  ApproveKycPayload,
  ChangeProviderLevelPayload,
  UpdateClassificationPayload,
  ApproveProposalPayload,
  RejectProposalPayload,
  ResolveProposalPayload,
  LevelProposal,
  LevelProposalsResponse,
  LevelProposalsSummary,
  WorkmanshipCasesData,
  CreateWorkmanshipCasePayload,
  CancelWorkmanshipCasePayload,
} from '../features/providers/providers.types';

function unwrapProviderResponse(response: ProviderDetailResponse | Provider): Provider {
  if (response && typeof response === 'object' && 'data' in response && response.data) {
    return response.data;
  }
  return response as Provider;
}

function normalizeProposalsList(response: LevelProposalsResponse | LevelProposal[]): LevelProposal[] {
  if (Array.isArray(response)) {
    return response;
  }
  if (response && typeof response === 'object' && Array.isArray(response.data)) {
    return response.data;
  }
  return [];
}

/**
 * Service API methods for managing service providers and KYC verifications.
 */
export const providerApi = {
  /**
   * Fetches a paginated list of providers with optional search and status filtering.
   * 
   * @param page - Page number (default: 1)
   * @param pageSize - Items per page (default: 20, max: 100)
   * @param q - Search query across name, email and phone
   * @param status - Optional status filter ('active' | 'suspended')
   * @returns Paginated list response containing providers and metadata
   */
  getProviders: async (
    page = 1,
    pageSize = 20,
    q?: string,
    status?: string,
    level?: string
  ): Promise<ProviderListResponse> => {
    const params = new URLSearchParams({
      page: String(page),
      page_size: String(Math.min(pageSize, 100)),
    });

    if (q && q.trim()) {
      params.append('q', q.trim());
    }

    // Backend rule: status must be active or suspended. Any other value gives 400.
    if (status && (status === 'active' || status === 'suspended')) {
      params.append('status', status);
    }

    // Backend rule: optional level filter (verified | confirmed | expert). Omitting means All.
    if (level && (level === 'verified' || level === 'confirmed' || level === 'expert')) {
      params.append('level', level);
    }

    return apiFetch<ProviderListResponse>(`/api/v1/admin/providers?${params.toString()}`);
  },

  /**
   * Fetches detailed profile information for a specific provider.
   * 
   * @param id - Provider unique ID
   * @returns Detailed Provider record
   */
  getProviderById: async (id: string): Promise<Provider> => {
    const response = await apiFetch<ProviderDetailResponse | Provider>(`/api/v1/admin/providers/${id}`);
    if (response && typeof response === 'object' && 'data' in response && response.data) {
      return response.data;
    }
    return response as Provider;
  },

  /**
   * Fetches detailed Didit KYC session and verification data for a provider.
   * 
   * @param id - Provider unique ID
   * @returns Provider KYC data object
   */
  getProviderKyc: async (id: string): Promise<ProviderKycData> => {
    const response = await apiFetch<ProviderKycDetailResponse>(`/api/v1/admin/providers/${id}/kyc`);
    if (response && typeof response === 'object' && 'data' in response && response.data) {
      return response.data;
    }
    return response as unknown as ProviderKycData;
  },

  /**
   * Suspends an active provider's account.
   * 
   * @param id - Provider unique ID
   * @returns Updated Provider record
   */
  suspendProvider: async (id: string): Promise<Provider> => {
    const response = await apiFetch<ProviderDetailResponse | Provider>(`/api/v1/admin/providers/${id}/suspend`, {
      method: 'POST',
    });
    if (response && typeof response === 'object' && 'data' in response && response.data) {
      return response.data;
    }
    return response as Provider;
  },

  /**
   * Reactivates a suspended provider's account.
   * 
   * @param id - Provider unique ID
   * @returns Updated Provider record
   */
  reactivateProvider: async (id: string): Promise<Provider> => {
    const response = await apiFetch<ProviderDetailResponse | Provider>(`/api/v1/admin/providers/${id}/reactivate`, {
      method: 'POST',
    });
    if (response && typeof response === 'object' && 'data' in response && response.data) {
      return response.data;
    }
    return response as Provider;
  },

  /**
   * Approves a provider's pending KYC verification, optionally specifying a starting level,
   * approved trade (`category_id`), and `years_in_trade` (0-60).
   *
   * @param id - Provider unique ID
   * @param payload - Optional level, category_id, and years_in_trade
   * @returns Updated Provider detail record
   */
  approveKyc: async (id: string, payload?: ApproveKycPayload): Promise<Provider> => {
    const body: ApproveKycPayload = {};
    if (payload?.level) body.level = payload.level;
    if (payload?.category_id) body.category_id = payload.category_id;
    if (typeof payload?.years_in_trade === 'number' && !Number.isNaN(payload.years_in_trade)) {
      body.years_in_trade = payload.years_in_trade;
    }

    const hasBody = Object.keys(body).length > 0;
    const response = await apiFetch<ProviderDetailResponse | Provider>(`/api/v1/admin/providers/${id}/kyc/approve`, {
      method: 'POST',
      ...(hasBody ? { body: JSON.stringify(body) } : {}),
    });
    return unwrapProviderResponse(response);
  },

  /**
   * Promotes or demotes an approved provider's Talent level with a mandatory admin note.
   *
   * @param id - Provider unique ID
   * @param payload - Target level and required note (3-500 trimmed chars)
   * @returns Updated full Provider detail including level_history
   */
  changeProviderLevel: async (id: string, payload: ChangeProviderLevelPayload): Promise<Provider> => {
    const response = await apiFetch<ProviderDetailResponse | Provider>(`/api/v1/admin/providers/${id}/level`, {
      method: 'POST',
      body: JSON.stringify({
        level: payload.level,
        note: payload.note.trim(),
      }),
    });
    return unwrapProviderResponse(response);
  },

  /**
   * Sets or corrects an approved provider's matched trade (`category_id`) and/or `years_in_trade` (0-60).
   *
   * @param id - Provider unique ID
   * @param payload - At least one of `category_id` or `years_in_trade`
   * @returns Updated full Provider detail
   */
  updateClassification: async (id: string, payload: UpdateClassificationPayload): Promise<Provider> => {
    const body: UpdateClassificationPayload = {};
    if (payload.category_id) body.category_id = payload.category_id;
    if (typeof payload.years_in_trade === 'number' && !Number.isNaN(payload.years_in_trade)) {
      body.years_in_trade = payload.years_in_trade;
    }

    const response = await apiFetch<ProviderDetailResponse | Provider>(
      `/api/v1/admin/providers/${id}/classification`,
      {
        method: 'PATCH',
        body: JSON.stringify(body),
      }
    );
    return unwrapProviderResponse(response);
  },

  /**
   * Fetches pending Talent level proposals (pre-sorted by backend).
   *
   * @returns Non-paginated array of level proposals
   */
  getLevelProposals: async (): Promise<LevelProposal[]> => {
    const response = await apiFetch<LevelProposalsResponse | LevelProposal[]>(
      '/api/v1/admin/providers/level-proposals'
    );
    return normalizeProposalsList(response);
  },

  /**
   * Approves a pending level proposal with an optional note (3-500 chars if sent).
   * Returns the refreshed full proposals list.
   */
  approveLevelProposal: async (
    proposalId: string,
    payload?: ApproveProposalPayload
  ): Promise<LevelProposal[]> => {
    const trimmedNote = payload?.note?.trim();
    const response = await apiFetch<LevelProposalsResponse | LevelProposal[]>(
      `/api/v1/admin/providers/level-proposals/${proposalId}/approve`,
      {
        method: 'POST',
        ...(trimmedNote ? { body: JSON.stringify({ note: trimmedNote }) } : {}),
      }
    );
    return normalizeProposalsList(response);
  },

  /**
   * Rejects a pending level proposal with a mandatory reason (3-500 chars).
   * Returns the refreshed full proposals list.
   */
  rejectLevelProposal: async (
    proposalId: string,
    payload: RejectProposalPayload
  ): Promise<LevelProposal[]> => {
    const response = await apiFetch<LevelProposalsResponse | LevelProposal[]>(
      `/api/v1/admin/providers/level-proposals/${proposalId}/reject`,
      {
        method: 'POST',
        body: JSON.stringify({ reason: payload.reason.trim() }),
      }
    );
    return normalizeProposalsList(response);
  },

  /**
   * Fetches pending proposals and alerts summary for sidebar/header badge and notifications dropdown.
   */
  getLevelProposalsSummary: async (lang: 'en' | 'fr' = 'en'): Promise<LevelProposalsSummary> => {
    const response = await apiFetch<{ data?: LevelProposalsSummary } | LevelProposalsSummary>(
      `/api/v1/admin/providers/level-proposals/summary?lang=${encodeURIComponent(lang)}`
    );
    if (response && typeof response === 'object' && 'data' in response && response.data) {
      return response.data;
    }
    return response as LevelProposalsSummary;
  },

  /**
   * Resolves a pending poor-workmanship alert with an admin warning note.
   * Returns the updated pending list.
   */
  resolveLevelProposal: async (
    proposalId: string,
    payload: ResolveProposalPayload
  ): Promise<LevelProposal[]> => {
    const response = await apiFetch<LevelProposalsResponse | LevelProposal[]>(
      `/api/v1/admin/providers/level-proposals/${proposalId}/resolve`,
      {
        method: 'POST',
        body: JSON.stringify({ note: payload.note.trim() }),
      }
    );
    return normalizeProposalsList(response);
  },

  /**
   * Fetches poor-workmanship case history and current count toward demotion for a provider.
   */
  getWorkmanshipCases: async (providerId: string): Promise<WorkmanshipCasesData> => {
    const response = await apiFetch<{ data?: WorkmanshipCasesData } | WorkmanshipCasesData>(
      `/api/v1/admin/providers/${providerId}/workmanship-cases`
    );
    if (response && typeof response === 'object' && 'data' in response && response.data) {
      return response.data;
    }
    return response as WorkmanshipCasesData;
  },

  /**
   * Records a poor-workmanship case against one of the provider's completed jobs.
   * Returns the updated workmanship cases state for the provider.
   */
  recordWorkmanshipCase: async (
    providerId: string,
    payload: CreateWorkmanshipCasePayload
  ): Promise<WorkmanshipCasesData> => {
    const response = await apiFetch<{ data?: WorkmanshipCasesData } | WorkmanshipCasesData>(
      `/api/v1/admin/providers/${providerId}/workmanship-cases`,
      {
        method: 'POST',
        body: JSON.stringify({
          booking_id: payload.booking_id,
          reason: payload.reason.trim(),
        }),
      }
    );
    if (response && typeof response === 'object' && 'data' in response && response.data) {
      return response.data;
    }
    return response as WorkmanshipCasesData;
  },

  /**
   * Cancels an upheld poor-workmanship case recorded by mistake.
   * Returns the updated workmanship cases state for the provider.
   */
  cancelWorkmanshipCase: async (
    providerId: string,
    caseId: string,
    payload: CancelWorkmanshipCasePayload
  ): Promise<WorkmanshipCasesData> => {
    const response = await apiFetch<{ data?: WorkmanshipCasesData } | WorkmanshipCasesData>(
      `/api/v1/admin/providers/${providerId}/workmanship-cases/${caseId}/cancel`,
      {
        method: 'POST',
        body: JSON.stringify({ reason: payload.reason.trim() }),
      }
    );
    if (response && typeof response === 'object' && 'data' in response && response.data) {
      return response.data;
    }
    return response as WorkmanshipCasesData;
  },

  /**
   * Rejects a provider's pending KYC submission with a mandatory reason code and optional admin note.
   * 
   * @param id - Provider unique ID
   * @param payload - Reason code and optional note
   * @returns Updated Provider record
   */
  rejectKyc: async (id: string, payload: KycRejectPayload): Promise<Provider> => {
    const response = await apiFetch<ProviderDetailResponse | Provider>(`/api/v1/admin/providers/${id}/kyc/reject`, {
      method: 'POST',
      body: JSON.stringify({
        reason_code: payload.reason_code,
        ...(payload.note?.trim() ? { note: payload.note.trim() } : {}),
      }),
    });
    if (response && typeof response === 'object' && 'data' in response && response.data) {
      return response.data;
    }
    return response as Provider;
  },

  /**
   * Asks the provider to redo failed KYC steps (resubmit).
   * Used when latest_session is In Review or Declined.
   * 
   * @param id - Provider unique ID
   * @returns Updated Provider record
   */
  resubmitKyc: async (id: string): Promise<Provider> => {
    const response = await apiFetch<ProviderDetailResponse | Provider>(`/api/v1/admin/providers/${id}/kyc/resubmit`, {
      method: 'POST',
    });
    if (response && typeof response === 'object' && 'data' in response && response.data) {
      return response.data;
    }
    return response as Provider;
  },

  /**
   * Resets attempts back to 3 and sets status back to pending.
   * Clears previous decision and reason.
   * 
   * @param id - Provider unique ID
   * @returns Updated Provider record
   */
  resetKycAttempts: async (id: string): Promise<Provider> => {
    const response = await apiFetch<ProviderDetailResponse | Provider>(`/api/v1/admin/providers/${id}/kyc/reset-attempts`, {
      method: 'POST',
    });
    if (response && typeof response === 'object' && 'data' in response && response.data) {
      return response.data;
    }
    return response as Provider;
  },
};
