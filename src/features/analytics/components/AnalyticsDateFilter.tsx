import React from 'react';
import { Calendar } from 'lucide-react';
import { useTranslation } from '../../../i18n';
import type { AnalyticsDateRange } from '../analytics.types';

interface AnalyticsDateFilterProps {
  selectedRange: AnalyticsDateRange;
  onChange: (range: AnalyticsDateRange) => void;
}

const RANGE_VALUES: AnalyticsDateRange[] = ['7d', '30d', '90d', '12m'];

/** Segmented time-range selector (`7D`, `30D`, `90D`, `12M`) for analytics queries. */
export const AnalyticsDateFilter: React.FC<AnalyticsDateFilterProps> = ({
  selectedRange,
  onChange,
}) => {
  const { t } = useTranslation();

  return (
    <div className="flex items-center gap-1 p-1 bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 rounded-xl shadow-2xs">
      <div className="hidden sm:flex items-center pl-2.5 pr-1.5 text-slate-500 dark:text-slate-400">
        <Calendar className="w-3.5 h-3.5 mr-1.5 text-[#38B449] dark:text-emerald-400" />
        <span className="text-[11px] font-bold uppercase tracking-wider">
          {t('analytics.dateFilter.period')}
        </span>
      </div>
      {RANGE_VALUES.map((value) => {
        const isSelected = selectedRange === value;
        return (
          <button
            key={value}
            type="button"
            onClick={() => onChange(value)}
            className={`px-3 py-1.5 rounded-lg text-xs transition-all duration-150 cursor-pointer ${
              isSelected
                ? 'bg-white dark:bg-slate-900 text-[#38B449] dark:text-emerald-400 shadow-xs ring-1 ring-slate-200/70 dark:ring-slate-700/80 font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium hover:bg-white/40 dark:hover:bg-slate-700/40'
            }`}
          >
            <span className="hidden sm:inline">{t(`analytics.dateFilter.ranges.${value}`)}</span>
            <span className="sm:hidden">{t(`analytics.dateFilter.shortRanges.${value}`)}</span>
          </button>
        );
      })}
    </div>
  );
};
