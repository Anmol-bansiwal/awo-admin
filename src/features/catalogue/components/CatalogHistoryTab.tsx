import React, { useState } from 'react';
import { Eye, History, User as UserIcon, X } from 'lucide-react';
import { ApiError } from '../../../api/apiUtils';
import { DataTable, type ColumnDef } from '../../../components/DataTable';
import { DetailsDrawer } from '../../../components/DetailsDrawer';
import { StatusBadge } from '../../../components/StatusBadge';
import { useTranslation, type TranslationKey } from '../../../i18n';
import { formatDateTime } from '../../../utils/formatters';
import type { CatalogChangeEntity, CatalogChangeEntry } from '../catalogue.types';
import { useCatalogChangesQuery } from '../hooks/useCatalogue';

interface CatalogHistoryTabProps {
  entityFilter: CatalogChangeEntity | 'all';
  entityIdFilter: string;
  onChangeEntityFilter: (entity: CatalogChangeEntity | 'all') => void;
  onClearEntityIdFilter: () => void;
}

const PAGE_SIZE = 20;

const ENTITY_META: Record<
  CatalogChangeEntity,
  { labelKey: TranslationKey; variant: 'info' | 'success' | 'warning' }
> = {
  package: { labelKey: 'catalogue.history.entities.package', variant: 'info' },
  service: { labelKey: 'catalogue.history.entities.service', variant: 'success' },
  option: { labelKey: 'catalogue.history.entities.option', variant: 'warning' },
};

function formatFieldValue(val: unknown): string {
  if (val === null || val === undefined) return '—';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

function getAllSnapshotKeys(
  before: Record<string, unknown> | null,
  after: Record<string, unknown> | null
): string[] {
  const keys = new Set<string>();
  if (before) Object.keys(before).forEach((k) => keys.add(k));
  if (after) Object.keys(after).forEach((k) => keys.add(k));
  return Array.from(keys);
}

function getChangedKeys(
  before: Record<string, unknown> | null,
  after: Record<string, unknown> | null
): string[] {
  return getAllSnapshotKeys(before, after).filter(
    (k) => formatFieldValue(before?.[k]) !== formatFieldValue(after?.[k])
  );
}

/**
 * Paginated catalogue audit log (`GET /api/v1/admin/catalog/changes`).
 * Displays Before vs After snapshots side by side with changed fields highlighted.
 */
export const CatalogHistoryTab: React.FC<CatalogHistoryTabProps> = ({
  entityFilter,
  entityIdFilter,
  onChangeEntityFilter,
  onClearEntityIdFilter,
}) => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [selectedEntry, setSelectedEntry] = useState<CatalogChangeEntry | null>(null);

  const { data, isLoading, isError, error, refetch } = useCatalogChangesQuery(
    entityFilter === 'all' ? undefined : entityFilter,
    entityIdFilter || undefined,
    page,
    PAGE_SIZE
  );

  const changes = data?.data ?? [];

  const columns: ColumnDef<CatalogChangeEntry>[] = [
    {
      key: 'created_at',
      header: t('catalogue.history.columns.date'),
      className: 'text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap',
      render: (row) => formatDateTime(row.created_at),
    },
    {
      key: 'entity',
      header: t('catalogue.history.columns.entity'),
      render: (row) => {
        const meta = ENTITY_META[row.entity];
        return (
          <div className="space-y-1">
            <StatusBadge
              label={meta ? t(meta.labelKey) : row.entity}
              variant={meta?.variant ?? 'info'}
              shape="pill"
              uppercase={false}
            />
            <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 block">
              {row.entity_id.slice(0, 10)}…
            </span>
          </div>
        );
      },
    },
    {
      key: 'action',
      header: t('catalogue.history.columns.action'),
      render: (row) => (
        <StatusBadge
          label={row.action === 'create' ? t('catalogue.history.created') : t('catalogue.history.updated')}
          variant={row.action === 'create' ? 'success' : 'neutral'}
          shape="rounded"
          uppercase={false}
        />
      ),
    },
    {
      key: 'diff',
      header: t('catalogue.history.columns.details'),
      render: (row) => {
        const changedKeys = getChangedKeys(row.before, row.after).slice(0, 4);

        if (changedKeys.length === 0) {
          return (
            <span className="text-xs text-slate-400 dark:text-slate-500 italic">
              {t('catalogue.history.noDiff')}
            </span>
          );
        }

        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 min-w-[260px] max-w-xl text-[11px]">
            <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                {t('catalogue.history.before')}
              </span>
              {row.before ? (
                changedKeys.map((k) => (
                  <div key={k} className="truncate text-slate-600 dark:text-slate-300">
                    <span className="font-mono text-slate-400">{k}:</span>{' '}
                    <span className="font-semibold text-rose-600 dark:text-rose-400">
                      {formatFieldValue(row.before?.[k])}
                    </span>
                  </div>
                ))
              ) : (
                <span className="text-slate-400 italic">—</span>
              )}
            </div>

            <div className="p-2 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-800/40 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block">
                {t('catalogue.history.after')}
              </span>
              {row.after ? (
                changedKeys.map((k) => (
                  <div key={k} className="truncate text-slate-700 dark:text-slate-200">
                    <span className="font-mono text-slate-400">{k}:</span>{' '}
                    <span className="font-bold text-[#38B449] dark:text-emerald-300">
                      {formatFieldValue(row.after?.[k])}
                    </span>
                  </div>
                ))
              ) : (
                <span className="text-slate-400 italic">—</span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: 'admin',
      header: t('catalogue.history.columns.admin'),
      render: (row) => (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
          <UserIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>{row.admin?.full_name || t('common.system')}</span>
        </span>
      ),
    },
    {
      key: 'inspect',
      header: '',
      align: 'right',
      render: (row) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedEntry(row);
          }}
          title={t('catalogue.history.inspectDiff')}
          aria-label={t('catalogue.history.inspectDiff')}
          className="p-1.5 rounded-lg text-slate-400 hover:text-[#38B449] dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
        >
          <Eye className="w-4 h-4" />
        </button>
      ),
    },
  ];

  const drawerKeys = selectedEntry
    ? getAllSnapshotKeys(selectedEntry.before, selectedEntry.after)
    : [];

  return (
    <div className="space-y-4">
      <DataTable<CatalogChangeEntry>
        data={changes}
        columns={columns}
        keyExtractor={(row) => row.id}
        onRowClick={setSelectedEntry}
        headerControl={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 rounded-xl">
                {(
                  [
                    { key: 'all', label: t('catalogue.history.filterAll') },
                    { key: 'package', label: t('catalogue.history.tabCounts.packages') },
                    { key: 'service', label: t('catalogue.history.tabCounts.services') },
                    { key: 'option', label: t('catalogue.history.tabCounts.options') },
                  ] as { key: CatalogChangeEntity | 'all'; label: string }[]
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      onChangeEntityFilter(item.key);
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs transition-all cursor-pointer ${
                      entityFilter === item.key
                        ? 'bg-white dark:bg-slate-900 text-[#38B449] dark:text-emerald-400 font-bold shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {entityIdFilter && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60 text-[11px] font-mono">
                  <span>{t('catalogue.history.idPrefix')}: {entityIdFilter.slice(0, 12)}…</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearEntityIdFilter();
                      setPage(1);
                    }}
                    aria-label={t('catalogue.history.clearIdFilter')}
                    className="hover:text-indigo-900 dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
            </div>

            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t('settings.history.newestFirst')}
            </span>
          </div>
        }
        isLoading={isLoading}
        loadingMessage={t('catalogue.history.loading')}
        isError={isError}
        errorMessage={
          error instanceof ApiError && (error.status === 401 || error.status === 403)
            ? t('catalogue.history.permissionDenied')
            : t('catalogue.history.loadFailed')
        }
        onRetry={() => void refetch()}
        emptyTitle={t('catalogue.history.emptyTitle')}
        emptyMessage={t('catalogue.history.emptyMessage')}
        emptyIcon={<History className="w-7 h-7 text-slate-400 dark:text-slate-500" />}
        pagination={{
          currentPage: data?.metadata?.page ?? page,
          pageSize: data?.metadata?.page_size ?? PAGE_SIZE,
          totalItems: data?.metadata?.total ?? 0,
          onPageChange: setPage,
          itemName: t('catalogue.history.itemName'),
        }}
      />

      {/* Side-by-Side Before & After Inspection Drawer */}
      <DetailsDrawer
        isOpen={Boolean(selectedEntry)}
        onClose={() => setSelectedEntry(null)}
        title={t('catalogue.history.snapshotTitle')}
        subtitle={
          selectedEntry
            ? `${ENTITY_META[selectedEntry.entity] ? t(ENTITY_META[selectedEntry.entity].labelKey) : selectedEntry.entity} · ${formatDateTime(selectedEntry.created_at)}`
            : undefined
        }
        icon={
          <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-100 dark:border-indigo-800/40 shrink-0">
            <History className="w-5 h-5" />
          </div>
        }
        maxWidthClassName="max-w-2xl"
      >
        {selectedEntry && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 text-xs">
              <div className="flex items-center gap-2">
                <StatusBadge
                  label={
                    ENTITY_META[selectedEntry.entity]
                      ? t(ENTITY_META[selectedEntry.entity].labelKey)
                      : selectedEntry.entity
                  }
                  variant={ENTITY_META[selectedEntry.entity]?.variant ?? 'info'}
                  shape="pill"
                  uppercase={false}
                />
                <span className="font-mono text-slate-500 dark:text-slate-400">
                  {selectedEntry.entity_id}
                </span>
              </div>
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {t('catalogue.history.byAdmin', {
                  name: selectedEntry.admin?.full_name || t('common.system'),
                })}
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-2.5 px-3">{t('catalogue.history.columns.field')}</th>
                    <th className="py-2.5 px-3">{t('catalogue.history.before')}</th>
                    <th className="py-2.5 px-3">{t('catalogue.history.after')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {drawerKeys.map((key) => {
                    const oldStr = formatFieldValue(selectedEntry.before?.[key]);
                    const newStr = formatFieldValue(selectedEntry.after?.[key]);
                    const isChanged = oldStr !== newStr;

                    return (
                      <tr
                        key={key}
                        className={
                          isChanged
                            ? 'bg-amber-50/60 dark:bg-amber-950/20'
                            : 'bg-white dark:bg-slate-900'
                        }
                      >
                        <td className="py-2.5 px-3 font-mono font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                          {key}
                        </td>
                        <td
                          className={`py-2.5 px-3 break-all ${
                            isChanged
                              ? 'text-rose-700 dark:text-rose-300 font-semibold'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {selectedEntry.before ? oldStr : '—'}
                        </td>
                        <td
                          className={`py-2.5 px-3 break-all ${
                            isChanged
                              ? 'text-[#38B449] dark:text-emerald-300 font-bold'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {selectedEntry.after ? newStr : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </DetailsDrawer>
    </div>
  );
};
