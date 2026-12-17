import React, { useState } from 'react';
import { DataTable } from '../../../components/DataTable';
import { AmountCards } from '../components/AmountCards';
import { FinanceHeader } from '../components/FinanceHeader';
import type { PaymentSummary, SummaryPeriod } from '../finance.types';
import { usePaymentSummaryQuery } from '../hooks/useFinance';
import { amountColumn, textColumn } from '../utils/columns';

type PeriodRow = PaymentSummary['periods'][number];

/** How far back each view goes, in days. */
const PERIODS: { value: SummaryPeriod; label: string; range: string; days?: number }[] = [
  { value: 'day', label: 'Daily', range: 'Last 30 days', days: 30 },
  { value: 'week', label: 'Weekly', range: 'Last 12 weeks', days: 84 },
  { value: 'month', label: 'Monthly', range: 'Last 365 days', days: 365 },
  { value: 'year', label: 'Yearly', range: 'Since the beginning' },
];

const COLUMNS = [
  textColumn<PeriodRow>('Period starting', (p) => p.start),
  amountColumn<PeriodRow>('Collected', (p) => p.collected),
  amountColumn<PeriodRow>('AWO commission', (p) => p.commission),
  amountColumn<PeriodRow>('Paid to providers', (p) => p.paid_out),
  amountColumn<PeriodRow>('Refunded', (p) => p.refunded),
];

/** Abidjan is UTC+0, so the UTC day is the local day. */
const daysAgo = (days: number): string =>
  new Date(Date.now() - (days - 1) * 86_400_000).toISOString().slice(0, 10);

/** Revenue analytics page (`/revenue-reports`) supporting daily/weekly/monthly/yearly aggregation. */
export const RevenueReports: React.FC = () => {
  const [period, setPeriod] = useState(PERIODS[2]);
  const { data, isLoading, isError, error, refetch } = usePaymentSummaryQuery(
    period.value,
    period.days ? daysAgo(period.days) : undefined
  );

  return (
    <div className="space-y-6 w-full min-w-0">
      <FinanceHeader
        title="Revenue Reports"
        description="Money counted on the day it moved. The commission is before complaint refunds."
      />
      <AmountCards
        items={[
          { label: 'Collected', value: data?.totals.collected },
          { label: 'AWO commission', value: data?.totals.commission },
          { label: 'Paid to providers', value: data?.totals.paid_out },
          { label: 'Refunded', value: data?.totals.refunded },
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
          {period.range}
        </span>
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          {PERIODS.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={item === period}
              onClick={() => setPeriod(item)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                item === period
                  ? 'bg-white dark:bg-slate-900 text-[#38B449] dark:text-emerald-400 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <DataTable<PeriodRow>
        data={data?.periods ?? []}
        columns={COLUMNS}
        keyExtractor={(p) => p.start}
        isLoading={isLoading}
        loadingMessage="Loading the report..."
        isError={isError}
        errorMessage={error?.message}
        onRetry={() => refetch()}
        emptyTitle="No money moved"
        emptyMessage="No payment, payout or refund in this period."
      />
    </div>
  );
};
