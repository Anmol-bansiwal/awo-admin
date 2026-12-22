import React from 'react';
import { RefreshCw } from 'lucide-react';
import { SearchBar } from '../../../components/SearchBar';
import { useTranslation } from '../../../i18n';

interface CasePageHeaderProps {
  title: string;
  subtitle: string;
  isFetching?: boolean;
  onRefresh: () => void;
}

/** Shared page title banner and manual refresh button for complaint/dispute views. */
export const CasePageHeader: React.FC<CasePageHeaderProps> = ({
  title,
  isFetching = false,
  onRefresh,
}) => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
        {title}
      </h2>

      <button
        type="button"
        onClick={onRefresh}
        disabled={isFetching}
        className="self-start sm:self-auto px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
        <span>{t('common.refresh')}</span>
      </button>
    </div>
  );
};

interface CaseFilterToolbarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  statusFilter: string;
  onStatusChange: (status: string) => void;
  priorityFilter?: string;
  onPriorityChange?: (priority: string) => void;
  searchPlaceholder?: string;
  statusLabel?: string;
}

/** Shared search, optional priority dropdown, and status filter toolbar for case tables. */
export const CaseFilterToolbar: React.FC<CaseFilterToolbarProps> = ({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusChange,
  priorityFilter,
  onPriorityChange,
  searchPlaceholder,
  statusLabel,
}) => {
  const { t } = useTranslation();
  return (
    <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between transition-colors">
      <div className="flex-1">
        <SearchBar
          value={searchQuery}
          onChange={onSearchChange}
          placeholder={searchPlaceholder || t('complaints.toolbar.searchPlaceholder')}
          size="sm"
        />
      </div>

      <div className="flex flex-wrap sm:flex-nowrap gap-2.5">
        {onPriorityChange && priorityFilter !== undefined && (
          <select
            value={priorityFilter}
            onChange={(e) => onPriorityChange(e.target.value)}
            className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#38B449]/20 focus:border-[#38B449] transition-all"
          >
            <option value="all">{t('complaints.toolbar.allPriorities')}</option>
            <option value="CRITICAL">{t('complaints.priorities.CRITICAL')}</option>
            <option value="HIGH">{t('complaints.priorities.HIGH')}</option>
            <option value="MEDIUM">{t('complaints.priorities.MEDIUM')}</option>
            <option value="LOW">{t('complaints.priorities.LOW')}</option>
          </select>
        )}

        <select
          value={statusFilter}
          onChange={(e) => onStatusChange(e.target.value)}
          className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#38B449]/20 focus:border-[#38B449] transition-all"
        >
          <option value="all">{statusLabel || t('complaints.toolbar.allStatuses')}</option>
          <option value="OPEN">{t('complaints.statuses.OPEN')}</option>
          <option value="UNDER_REVIEW">{t('complaints.statuses.UNDER_REVIEW')}</option>
          <option value="RESOLVED">{t('complaints.statuses.RESOLVED')}</option>
          <option value="REJECTED">{t('complaints.statuses.REJECTED')}</option>
          <option value="ESCALATED">{t('complaints.statuses.ESCALATED')}</option>
        </select>
      </div>
    </div>
  );
};
