import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { CheckCircle2 } from 'lucide-react';
import { useTranslation } from '../../../i18n';
import type { BookingTrendsReport } from '../analytics.types';

interface BookingTrendsChartProps {
  report?: BookingTrendsReport;
  isLoading?: boolean;
}

/** Grouped bar chart comparing completed, active, and cancelled bookings over time. */
export const BookingTrendsChart: React.FC<BookingTrendsChartProps> = ({ report, isLoading }) => {
  const { t, lang } = useTranslation();

  if (isLoading || !report) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs h-84 flex flex-col justify-between animate-pulse">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-4 w-36 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-3 w-56 bg-slate-100 dark:bg-slate-850 rounded" />
          </div>
          <div className="h-8 w-24 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        </div>
        <div className="h-52 w-full bg-slate-100/60 dark:bg-slate-800/40 rounded-xl flex items-center justify-center text-xs text-slate-400">
          {t('analytics.bookingTrends.loading')}
        </div>
      </div>
    );
  }

  const { summary, timeline } = report;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-md transition-all duration-200 space-y-5 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
        <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
          {t('analytics.bookingTrends.title')}
        </h3>

        <div className="flex items-center gap-4 text-xs font-semibold self-start sm:self-auto">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border border-blue-200/60 dark:border-blue-800/40 font-bold">
            <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>{t('analytics.bookingTrends.completionBadge', { rate: summary.completionRate })}</span>
          </div>
          <div className="text-right">
            <span className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              {t('analytics.bookingTrends.volumeLabel')}
            </span>
            <span className="text-sm font-extrabold text-slate-900 dark:text-white">
              {summary.totalBookings.toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US')}
            </span>
          </div>
        </div>
      </div>

      <div className="h-[300px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={timeline} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} barGap={3}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" opacity={0.5} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: '#94A3B8' }}
              axisLine={{ stroke: '#E2E8F0' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#94A3B8' }}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0F172A',
                borderRadius: '14px',
                border: '1px solid rgba(255,255,255,0.08)',
                boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.4)',
                color: '#fff',
                fontSize: '12px',
                padding: '10px 14px',
              }}
              labelStyle={{ fontWeight: 'bold', color: '#F8FAFC', marginBottom: '6px' }}
            />
            <Legend
              verticalAlign="top"
              align="right"
              iconType="circle"
              wrapperStyle={{ fontSize: '11px', fontWeight: 600, paddingBottom: '12px' }}
            />
            <Bar dataKey="completed" name={t('analytics.bookingTrends.seriesCompleted')} fill="#38B449" radius={[5, 5, 0, 0]} />
            <Bar dataKey="active" name={t('analytics.bookingTrends.seriesActive')} fill="#2563eb" radius={[5, 5, 0, 0]} />
            <Bar dataKey="cancelled" name={t('analytics.bookingTrends.seriesCancelled')} fill="#f43f5e" radius={[5, 5, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
