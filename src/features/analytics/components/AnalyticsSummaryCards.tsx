import React from 'react';
import {
  Users,
  Calendar,
  Banknote,
  UserCheck,
  Activity,
} from 'lucide-react';
import { useTranslation } from '../../../i18n';
import type { AnalyticsOverview } from '../analytics.types';

interface AnalyticsSummaryCardsProps {
  overview?: AnalyticsOverview;
  isLoading?: boolean;
}

/** Five-card KPI summary row with loading skeleton state for the analytics dashboard. */
export const AnalyticsSummaryCards: React.FC<AnalyticsSummaryCardsProps> = ({
  overview,
  isLoading,
}) => {
  const { t } = useTranslation();

  if (isLoading || !overview) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            className="p-3.5 sm:p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs animate-pulse space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <div className="h-3 w-16 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="w-7 h-7 rounded-lg bg-slate-200 dark:bg-slate-800" />
            </div>
            <div className="h-6 w-20 bg-slate-200 dark:bg-slate-800 rounded" />
          </div>
        ))}
      </div>
    );
  }

  const cards = [
    {
      label: t('analytics.summary.totalUsers'),
      metric: overview.totalUsers,
      icon: Users,
      iconBg: 'bg-emerald-50 dark:bg-emerald-950/50',
      iconBorder: 'border-emerald-100 dark:border-emerald-900/40',
      iconColor: 'text-[#38B449] dark:text-emerald-400',
    },
    {
      label: t('analytics.summary.totalBookings'),
      metric: overview.totalBookings,
      icon: Calendar,
      iconBg: 'bg-blue-50 dark:bg-blue-950/50',
      iconBorder: 'border-blue-100 dark:border-blue-900/40',
      iconColor: 'text-blue-600 dark:text-blue-400',
    },
    {
      label: t('analytics.summary.grossRevenue'),
      metric: overview.grossRevenue,
      icon: Banknote,
      iconBg: 'bg-emerald-50 dark:bg-emerald-950/50',
      iconBorder: 'border-emerald-100 dark:border-emerald-900/40',
      iconColor: 'text-[#38B449] dark:text-emerald-400',
    },
    {
      label: t('analytics.summary.activeProviders'),
      metric: overview.activeProviders,
      icon: UserCheck,
      iconBg: 'bg-purple-50 dark:bg-purple-950/50',
      iconBorder: 'border-purple-100 dark:border-purple-900/40',
      iconColor: 'text-purple-600 dark:text-purple-400',
    },
    {
      label: t('analytics.summary.engagementRate'),
      metric: overview.engagementRate,
      icon: Activity,
      iconBg: 'bg-amber-50 dark:bg-amber-950/50',
      iconBorder: 'border-amber-100 dark:border-amber-900/40',
      iconColor: 'text-amber-600 dark:text-amber-400',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
      {cards.map((c, idx) => {
        const Icon = c.icon;

        return (
          <div
            key={idx}
            className="p-3.5 sm:p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-200 flex flex-col justify-between group"
          >
            {/* Header row: Title and Icon */}
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-inter truncate"
                title={c.label}
              >
                {c.label}
              </span>
              <div
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg ${c.iconBg} ${c.iconColor} border ${c.iconBorder} flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform duration-200`}
              >
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2]" />
              </div>
            </div>

            {/* Metric Value */}
            <div
              className="mt-2 text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight truncate"
              title={c.metric.value}
            >
              {c.metric.value}
            </div>
          </div>
        );
      })}
    </div>
  );
};
