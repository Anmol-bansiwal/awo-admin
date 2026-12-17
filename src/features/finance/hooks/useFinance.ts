import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { financeApi, type FinanceResource } from '../finance.api';
import type { SummaryPeriod } from '../finance.types';

/** Every finance query starts with this key, so one invalidation refreshes them all. */
export const FINANCE_KEY = 'finance';

export const useFinanceListQuery = <T>(
  resource: FinanceResource,
  page: number,
  pageSize: number,
  status: string,
  search: string
) =>
  useQuery({
    queryKey: [FINANCE_KEY, resource, { page, pageSize, status, search }],
    queryFn: () => financeApi.list<T>(resource, page, pageSize, status, search),
    placeholderData: keepPreviousData,
  });

export const usePaymentDetailsQuery = (id: string) =>
  useQuery({
    queryKey: [FINANCE_KEY, 'payment', id],
    queryFn: () => financeApi.getPayment(id),
  });

export const usePaymentSummaryQuery = (period: SummaryPeriod = 'month', from?: string) =>
  useQuery({
    queryKey: [FINANCE_KEY, 'summary', { period, from }],
    queryFn: () => financeApi.getSummary(period, from),
  });

export const useCommissionSettingsQuery = () =>
  useQuery({
    queryKey: [FINANCE_KEY, 'commission'],
    queryFn: async () =>
      (await financeApi.getSettings()).filter((setting) => setting.group === 'commission'),
  });

/** Runs any finance change, then refreshes what is on screen. */
export const useFinanceMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (run: () => Promise<unknown>) => run(),
    // Also after an error: the record may have changed since it was displayed.
    onSettled: () => queryClient.invalidateQueries({ queryKey: [FINANCE_KEY] }),
  });
};
