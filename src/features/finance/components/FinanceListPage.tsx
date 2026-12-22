import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { DataTable, type ColumnDef } from '../../../components/DataTable';
import { DetailsDrawer } from '../../../components/DetailsDrawer';
import { ToastAlert, type ToastMessage } from '../../../components/ToastAlert';
import type { FinanceResource } from '../finance.api';
import { useFinanceListQuery } from '../hooks/useFinance';
import { humanize } from '../utils/financeFormatters';
import { useTranslation } from '../../../i18n';
import { FinanceActionModal, type FinanceAction } from './FinanceActionModal';
import { FinanceHeader } from './FinanceHeader';

const PAGE_SIZE = 20;

const BUTTON_CLASS = {
  success: 'bg-brand-gradient hover:opacity-95',
  danger: 'bg-[#BA1A1A] hover:bg-[#a01616]',
  warning: 'bg-amber-600 hover:bg-amber-700',
};

const STATUS_KEYS = {
  created: true,
  pending: true,
  held: true,
  released: true,
  refund_pending: true,
  refunded: true,
  expired: true,
  cancelled: true,
  scheduled: true,
  blocked: true,
  processing: true,
  paid: true,
  failed: true,
  approved: true,
  rejected: true,
  replaced: true,
  open: true,
  settled: true,
  waived: true,
  awaiting_approval: true,
  completed: true,
  to_decide: true,
  waiting: true,
  resolved: true,
  succeeded: true,
} as const;

interface FinanceListPageProps<T> {
  title: string;
  description: string;
  resource: FinanceResource;
  itemName: string;
  rowKey: (item: T) => string;
  columns: ColumnDef<T>[];
  /** Values the backend accepts. */
  statuses?: string[];
  defaultStatus?: string;
  searchPlaceholder?: string;
  drawerTitle: string;
  renderDetails: (item: T) => React.ReactNode;
  /** What an admin can do with this record now. */
  actions?: (item: T) => FinanceAction[];
  /** Shown above the filters. */
  children?: React.ReactNode;
}

/** A finance list with its filters, its details drawer and its actions. */
export function FinanceListPage<T>({
  title,
  description,
  resource,
  itemName,
  rowKey,
  columns,
  statuses,
  defaultStatus = '',
  searchPlaceholder,
  drawerTitle,
  renderDetails,
  actions,
  children,
}: FinanceListPageProps<T>) {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState(defaultStatus);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<T | null>(null);
  const [action, setAction] = useState<FinanceAction | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const { data, isLoading, isError, error, refetch } = useFinanceListQuery<T>(
    resource,
    page,
    PAGE_SIZE,
    status,
    search
  );
  const available = selected && actions ? actions(selected) : [];

  return (
    <div className="space-y-6 w-full min-w-0">
      <FinanceHeader title={title} description={description} />
      <ToastAlert toast={toast} onClose={() => setToast(null)} />
      {children}

      {(searchPlaceholder || statuses) && (
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row gap-3 items-stretch sm:items-center transition-colors">
          {searchPlaceholder && (
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                aria-label={searchPlaceholder}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={searchPlaceholder}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#38B449]/20 focus:border-[#38B449] transition-all"
              />
            </div>
          )}
          {statuses && (
            <select
              aria-label={t('finance.common.statusAria')}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#38B449]/20 focus:border-[#38B449] transition-all"
            >
              <option value="">{t('finance.common.allStatuses')}</option>
              {statuses.map((value) => (
                <option key={value} value={value}>
                  {value in STATUS_KEYS
                    ? t(`finance.statuses.${value as keyof typeof STATUS_KEYS}`)
                    : humanize(value)}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      <DataTable<T>
        data={data?.data ?? []}
        columns={columns}
        keyExtractor={rowKey}
        onRowClick={setSelected}
        isLoading={isLoading}
        loadingMessage={t('finance.common.loadingItems', { items: itemName })}
        isError={isError}
        errorMessage={error?.message}
        onRetry={() => refetch()}
        emptyTitle={t('finance.common.emptyTitle', { items: itemName })}
        emptyMessage={t('finance.common.emptyMessage')}
        pagination={{
          currentPage: page,
          pageSize: PAGE_SIZE,
          totalItems: data?.metadata.total ?? 0,
          onPageChange: setPage,
          itemName,
        }}
      />

      <DetailsDrawer
        isOpen={selected !== null}
        // Escape closes the confirmation first.
        onClose={() => !action && setSelected(null)}
        title={drawerTitle}
        maxWidthClassName="max-w-xl"
        footer={
          available.length > 0 ? (
            <div className="flex flex-wrap items-center justify-end gap-2">
              {available.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setAction(item)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold text-white shadow-sm transition-all cursor-pointer ${BUTTON_CLASS[item.variant]}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : undefined
        }
      >
        {selected && <div className="space-y-6">{renderDetails(selected)}</div>}
      </DetailsDrawer>

      {action && (
        <FinanceActionModal
          action={action}
          onClose={() => setAction(null)}
          onDone={(text) => {
            setAction(null);
            setSelected(null);
            setToast({ type: 'success', text });
          }}
        />
      )}
    </div>
  );
}
