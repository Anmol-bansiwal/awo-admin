import { apiFetch } from '../../api/apiUtils';
import type {
  MobileMoneyAccount,
  Paginated,
  PaymentDetails,
  PaymentSummary,
  Setting,
  SummaryPeriod,
} from './finance.types';

const BASE = '/api/v1/admin';

/** Paginated lists of the payment API that share the same query parameters. */
export type FinanceResource =
  | 'payments'
  | 'payouts'
  | 'refunds'
  | 'payout-accounts'
  | 'deductions'
  | 'job-stops'
  | 'receipts'
  | 'payment-alerts';

const get = async <T>(path: string): Promise<T> =>
  (await apiFetch<{ data: T }>(`${BASE}/${path}`)).data;

const post = (path: string, body: object = {}) =>
  apiFetch<unknown>(`${BASE}/${path}`, { method: 'POST', body: JSON.stringify(body) });

/** Service API methods for payments, payouts, refunds and their settings. */
export const financeApi = {
  list: <T>(resource: FinanceResource, page: number, pageSize: number, status = '', search = '') => {
    const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
    if (status) params.append('status', status);
    if (search.trim()) params.append('search', search.trim());
    return apiFetch<Paginated<T>>(`${BASE}/${resource}?${params.toString()}`);
  },

  getPayment: (id: string) => get<PaymentDetails>(`payments/${id}`),

  /** `from` is a day (YYYY-MM-DD). Without it, everything. */
  getSummary: (period: SummaryPeriod = 'month', from?: string) =>
    get<PaymentSummary>(`payments/summary?period=${period}${from ? `&from=${from}` : ''}`),

  retryPayout: (id: string) => post(`payouts/${id}/retry`),

  approveRefund: (id: string) => post(`refunds/${id}/approve`),
  /** Without `account`, the money goes to the number the client paid with. */
  retryRefund: (id: string, account?: MobileMoneyAccount) =>
    post(`refunds/${id}/retry`, account ? { account } : {}),

  approvePayoutAccount: (id: string) => post(`payout-accounts/${id}/approve`),
  rejectPayoutAccount: (id: string, reason: string) =>
    post(`payout-accounts/${id}/reject`, { reason }),

  waiveDeduction: (id: string, reason: string) => post(`deductions/${id}/waive`, { reason }),
  resumeJobs: (providerId: string) => post(`providers/${providerId}/resume-jobs`),

  decideJobStop: (id: string, outcome: string, note: string) =>
    post(`job-stops/${id}/decide`, { outcome, note }),

  getSettings: () => get<Setting[]>('settings'),
  updateSettings: (settings: { key: string; value: number }[]) =>
    apiFetch<unknown>(`${BASE}/settings`, { method: 'PUT', body: JSON.stringify({ settings }) }),
};
