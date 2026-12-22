import React, { useState } from 'react';
import { DataTable } from '../../../components/DataTable';
import { useTranslation } from '../../../i18n';
import { AmountCards } from '../components/AmountCards';
import { FinanceHeader } from '../components/FinanceHeader';
import type { PaymentSummary, SummaryPeriod } from '../finance.types';
import { usePaymentSummaryQuery } from '../hooks/useFinance';
import { amountColumn, textColumn } from '../utils/columns';

type PeriodRow = PaymentSummary['periods'][number];

/** How far back each view goes, in days. */
const PERIODS: { value: SummaryPeriod; days?: number }[] = [
  { value: 'day', days: 30 },
  { value: 'week', days: 84 },
  { value: 'month', days: 365 },
  { value: 'year' },
];

/** Abidjan is UTC+0, so the UTC day is the local day. */
const daysAgo = (days: number): string =>
  new Date(Date.now() - (days - 1) * 86_400_000).toISOString().slice(0, 10);

/** Revenue analytics page (`/revenue-reports`) supporting daily/weekly/monthly/yearly aggregation. */
export const RevenueReports: React.FC = () => {
  const { t } = useTranslation();
  const [period, setPeriod] = useState(PERIODS[2]);
  const { data, isLoading, isError, error, refetch } = usePaymentSummaryQuery(
    period.value,
    period.days ? daysAgo(period.days) : undefined
  );

  const columns = [
    textColumn<PeriodRow>(t('finance.columns.periodStarting'), (p) => p.start),
    amountColumn<PeriodRow>(t('finance.columns.collected'), (p) => p.collected),
    amountColumn<PeriodRow>(t('finance.columns.commission'), (p) => p.commission),
    amountColumn<PeriodRow>(t('finance.columns.paidToProviders'), (p) => p.paid_out),
    amountColumn<PeriodRow>(t('finance.columns.refunded'), (p) => p.refunded),
  ];

  return (
    <div className="space-y-6 w-full min-w-0">
      <FinanceHeader
        title={t('finance.revenueReports.title')}
        description={t('finance.revenueReports.description')}
      />
      <AmountCards
        items={[
          { label: t('finance.columns.collected'), value: data?.totals.collected },
          { label: t('finance.columns.commission'), value: data?.totals.commission },
          { label: t('finance.columns.paidToProviders'), value: data?.totals.paid_out },
          { label: t('finance.columns.refunded'), value: data?.totals.refunded },
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
          {t(`finance.revenueReports.ranges.${period.value}`)}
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
              {t(`finance.revenueReports.periods.${item.value}`)}
            </button>
          ))}
        </div>
      </div>
      <DataTable<PeriodRow>
        data={data?.periods ?? []}
        columns={columns}
        keyExtractor={(p) => p.start}
        isLoading={isLoading}
        loadingMessage={t('finance.revenueReports.loading')}
        isError={isError}
        errorMessage={error?.message}
        onRetry={() => refetch()}
        emptyTitle={t('finance.revenueReports.emptyTitle')}
        emptyMessage={t('finance.revenueReports.emptyMessage')}
      />
    </div>
  );
};
