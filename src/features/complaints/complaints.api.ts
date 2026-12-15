import { apiFetch } from '../../api/apiUtils';
import type {
  ComplaintCase,
  DisputeListResponse,
  ProviderDispute,
  RefundRequestCase,
  RefundRequestListResponse,
  EscalationCase,
  EscalationListResponse,
  JobComplaint,
  JobComplaintDetailResponse,
  JobComplaintListResponse,
  SettleComplaintPayload,
} from './complaints.types';

/**
 * Service API methods for customer complaints, provider disputes, refund requests, and escalations.
 */
export const complaintsApi = {
  /**
   * Lists customer job complaints (`GET /api/v1/admin/complaints`).
   * Open complaints appear first, then newest first.
   */
  getComplaints: async (
    page = 1,
    pageSize = 20,
    status?: string
  ): Promise<JobComplaintListResponse> => {
    const params = new URLSearchParams({
      page: String(page),
      page_size: String(pageSize),
    });
    if (status === 'open' || status === 'settled') {
      params.append('status', status);
    }

    const response = await apiFetch<JobComplaintListResponse | JobComplaint[]>(
      `/api/v1/admin/complaints?${params.toString()}`
    );

    if (Array.isArray(response)) {
      return {
        data: response,
        metadata: {
          page,
          page_size: pageSize,
          total: response.length,
        },
      };
    }

    return {
      data: Array.isArray(response?.data) ? response.data : [],
      metadata: response?.metadata ?? {
        page,
        page_size: pageSize,
        total: Array.isArray(response?.data) ? response.data.length : 0,
      },
    };
  },

  /**
   * Fetches open complaints count (`status=open&page_size=1`) for sidebar badge.
   */
  getOpenComplaintsCount: async (): Promise<number> => {
    const response = await complaintsApi.getComplaints(1, 1, 'open');
    return response.metadata?.total ?? response.data.length;
  },

  /**
   * Settles an open customer complaint (`POST /api/v1/admin/complaints/:id/settle`).
   * Assigning `responsible: 'provider'` automatically records a poor-workmanship case.
   */
  settleComplaint: async (id: string, payload: SettleComplaintPayload): Promise<JobComplaint> => {
    const response = await apiFetch<JobComplaintDetailResponse | JobComplaint>(
      `/api/v1/admin/complaints/${id}/settle`,
      {
        method: 'POST',
        body: JSON.stringify({
          responsible: payload.responsible,
          note: payload.note.trim(),
        }),
      }
    );

    if (response && typeof response === 'object' && 'data' in response && response.data) {
      return response.data;
    }
    return response as JobComplaint;
  },

  getDisputes: async (
    page = 1,
    pageSize = 20,
    status?: string,
    search?: string
  ): Promise<DisputeListResponse> => {
    const params = new URLSearchParams({
      page: String(page),
      page_size: String(pageSize),
    });
    if (status && status !== 'all') params.append('status', status);
    if (search && search.trim()) params.append('search', search.trim());

    const response = await apiFetch<DisputeListResponse | ProviderDispute[]>(
      `/api/v1/admin/disputes?${params.toString()}`
    );

    if (Array.isArray(response)) {
      return {
        data: response,
        metadata: {
          page,
          page_size: pageSize,
          total: response.length,
        },
      };
    }
    return response;
  },

  getDisputeById: async (id: string): Promise<ProviderDispute> => {
    return apiFetch<ProviderDispute>(`/api/v1/admin/disputes/${id}`);
  },

  getRefundRequests: async (
    page = 1,
    pageSize = 20,
    status?: string,
    search?: string
  ): Promise<RefundRequestListResponse> => {
    const params = new URLSearchParams({
      page: String(page),
      page_size: String(pageSize),
    });
    if (status && status !== 'all') params.append('status', status);
    if (search && search.trim()) params.append('search', search.trim());

    const response = await apiFetch<RefundRequestListResponse | RefundRequestCase[]>(
      `/api/v1/admin/refund-requests?${params.toString()}`
    );

    if (Array.isArray(response)) {
      return {
        data: response,
        metadata: {
          page,
          page_size: pageSize,
          total: response.length,
        },
      };
    }
    return response;
  },

  getRefundRequestById: async (id: string): Promise<RefundRequestCase> => {
    return apiFetch<RefundRequestCase>(`/api/v1/admin/refund-requests/${id}`);
  },

  getEscalations: async (
    page = 1,
    pageSize = 20,
    status?: string,
    search?: string,
    priority?: string
  ): Promise<EscalationListResponse> => {
    const params = new URLSearchParams({
      page: String(page),
      page_size: String(pageSize),
    });
    if (status && status !== 'all') params.append('status', status);
    if (search && search.trim()) params.append('search', search.trim());
    if (priority && priority !== 'all') params.append('priority', priority);

    const response = await apiFetch<EscalationListResponse | EscalationCase[]>(
      `/api/v1/admin/escalations?${params.toString()}`
    );

    if (Array.isArray(response)) {
      return {
        data: response,
        metadata: {
          page,
          page_size: pageSize,
          total: response.length,
        },
      };
    }
    return response;
  },

  getEscalationById: async (id: string): Promise<EscalationCase> => {
    return apiFetch<EscalationCase>(`/api/v1/admin/escalations/${id}`);
  },

  approveRefundRequest: async (id: string, notes?: string): Promise<RefundRequestCase> => {
    return apiFetch<RefundRequestCase>(`/api/v1/admin/refund-requests/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify({ notes }),
    });
  },

  rejectRefundRequest: async (id: string, reason?: string): Promise<RefundRequestCase> => {
    return apiFetch<RefundRequestCase>(`/api/v1/admin/refund-requests/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  getCaseById: async (id: string): Promise<ComplaintCase> => {
    return apiFetch<ComplaintCase>(`/api/v1/admin/cases/${id}`);
  },
};
