import React from 'react';
import { Calendar, Download, Loader2 } from 'lucide-react';
import { useTranslation } from '../i18n';
import { DATE_PERIOD_OPTIONS, type DatePeriod } from '../utils/exportExcel';

interface PeriodExportBarProps {
  period: DatePeriod;
  onPeriodChange: (period: DatePeriod) => void;
  totalCount?: number;
  isExporting?: boolean;
  isLoading?: boolean;
  onExport: () => void;
}

/** Shared rolling period filter pills + Excel export button for Customers, Providers, and Bookings. */
export const PeriodExportBar: React.FC<PeriodExportBarProps> = ({
  period,
  onPeriodChange,
  totalCount,
  isExporting = false,
  isLoading = false,
  onExport,
}) => {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
      <div
        role="group"
        aria-label={t('dashboard.periodFilter.label')}
        className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 rounded-xl shadow-2xs self-start"
      >
        <div className="hidden sm:flex items-center pl-2.5 pr-1.5 text-slate-500 dark:text-slate-400">
          <Calendar className="w-3.5 h-3.5 mr-1.5 text-[#38B449] dark:text-emerald-400" />
          <span className="text-[11px] font-bold uppercase tracking-wider">
            {t('dashboard.periodFilter.label')}:
          </span>
        </div>
        {DATE_PERIOD_OPTIONS.map((opt) => {
          const isSelected = period === opt;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onPeriodChange(opt)}
              aria-pressed={isSelected}
              className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs transition-all duration-150 cursor-pointer ${
                isSelected
                  ? 'bg-white dark:bg-slate-900 text-[#38B449] dark:text-emerald-400 shadow-xs ring-1 ring-slate-200/70 dark:ring-slate-700/80 font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium hover:bg-white/40 dark:hover:bg-slate-700/40'
              }`}
            >
              <span className="hidden xl:inline">{t(`dashboard.periodFilter.${opt}`)}</span>
              <span className="xl:hidden">{t(`dashboard.periodFilter.short.${opt}`)}</span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-3 self-start md:self-auto">
        {typeof totalCount === 'number' && !isLoading && (
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300 tabular-nums px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700">
            {totalCount.toLocaleString('fr-FR')}
          </span>
        )}
        <button
          type="button"
          onClick={onExport}
          disabled={isExporting || isLoading}
          className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-xl bg-brand-gradient hover:opacity-95 text-white text-xs font-semibold shadow-sm shadow-emerald-600/20 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isExporting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Download className="w-3.5 h-3.5" />
          )}
          <span>
            {isExporting ? t('dashboard.export.exporting') : t('dashboard.export.button')}
          </span>
        </button>
      </div>
    </div>
  );
};
