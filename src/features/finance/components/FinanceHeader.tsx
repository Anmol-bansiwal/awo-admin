import React from 'react';
import { RefreshCw } from 'lucide-react';
import { useIsFetching, useQueryClient } from '@tanstack/react-query';
import { FINANCE_KEY } from '../hooks/useFinance';
import { useTranslation } from '../../../i18n';

/** Title of a finance page, with a button that reloads its data. */
export const FinanceHeader: React.FC<{ title: string; description: string }> = ({
  title,
  description,
}) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const isFetching = useIsFetching({ queryKey: [FINANCE_KEY] }) > 0;
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">{title}</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{description}</p>
      </div>
      <button
        type="button"
        onClick={() => queryClient.invalidateQueries({ queryKey: [FINANCE_KEY] })}
        disabled={isFetching}
        className="self-start sm:self-auto px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
        <span>{t('common.refresh')}</span>
      </button>
    </div>
  );
};
