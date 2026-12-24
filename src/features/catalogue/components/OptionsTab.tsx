import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  History,
  ListPlus,
  Loader2,
  Pencil,
  Plus,
  X,
} from 'lucide-react';
import { ApiError, getApiErrorCode } from '../../../api/apiUtils';
import { DataTable, type ColumnDef } from '../../../components/DataTable';
import { formatCurrency } from '../../../utils/formatters';
import { useTranslation } from '../../../i18n';
import type {
  CatalogChangeEntity,
  CatalogOption,
  UpdateCatalogOptionPayload,
} from '../catalogue.types';
import {
  useCatalogOptionsQuery,
  useCreateCatalogOptionMutation,
  useUpdateCatalogOptionMutation,
} from '../hooks/useCatalogue';

interface OptionsTabProps {
  categoryId: string;
  categoryName: string;
  isActiveFilter?: boolean;
  onOpenHistory: (entity: CatalogChangeEntity, entityId: string) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

interface OptionFormState {
  key: string;
  name: string;
  frName: string;
  price: string;
  unit: string;
  frUnit: string;
  duration_minutes: string;
  sort_order: string;
  is_active: boolean;
}

const INITIAL_FORM: OptionFormState = {
  key: '',
  name: '',
  frName: '',
  price: '1500',
  unit: 'package',
  frUnit: 'forfait',
  duration_minutes: '30',
  sort_order: '1',
  is_active: true,
};

/**
 * Catalogue extras / options tab (`GET / POST / PATCH /admin/catalog/options`).
 */
export const OptionsTab: React.FC<OptionsTabProps> = ({
  categoryId,
  categoryName,
  isActiveFilter,
  onOpenHistory,
  onToast,
}) => {
  const { t } = useTranslation();
  const { data: options = [], isLoading, isError, error, refetch } = useCatalogOptionsQuery(
    { categoryId, isActive: isActiveFilter },
    Boolean(categoryId)
  );

  const createMutation = useCreateCatalogOptionMutation();
  const updateMutation = useUpdateCatalogOptionMutation();

  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingOption, setEditingOption] = useState<CatalogOption | null>(null);
  const [form, setForm] = useState<OptionFormState>(INITIAL_FORM);
  const [modalError, setModalError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  useEffect(() => {
    if (!modalMode) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        setModalMode(null);
        setEditingOption(null);
        setModalError(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalMode, isSubmitting]);

  const openCreateModal = () => {
    setEditingOption(null);
    setForm({
      ...INITIAL_FORM,
      sort_order: String(options.length + 1),
    });
    setModalError(null);
    setModalMode('create');
  };

  const openEditModal = (opt: CatalogOption) => {
    setEditingOption(opt);
    setForm({
      key: opt.key || '',
      name: opt.name || '',
      frName: opt.translations?.fr?.name || '',
      price: String(opt.price),
      unit: opt.unit || '',
      frUnit: opt.translations?.fr?.unit || '',
      duration_minutes: String(opt.duration_minutes ?? 0),
      sort_order: String(opt.sort_order ?? 1),
      is_active: opt.is_active,
    });
    setModalError(null);
    setModalMode('edit');
  };

  const closeModal = () => {
    if (isSubmitting) return;
    setModalMode(null);
    setEditingOption(null);
    setModalError(null);
  };

  const handleToggleActive = async (opt: CatalogOption) => {
    if (togglingId) return;
    setTogglingId(opt.id);
    try {
      await updateMutation.mutateAsync({
        id: opt.id,
        payload: { is_active: !opt.is_active },
      });
      onToast(
        'success',
        t(
          opt.is_active
            ? 'catalogue.options.deactivatedToast'
            : 'catalogue.options.activatedToast',
          { name: opt.name }
        )
      );
    } catch {
      onToast('error', t('catalogue.options.statusUpdateFailed'));
    } finally {
      setTogglingId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalMode || submittingRef.current) return;

    const trimmedName = form.name.trim();
    const trimmedUnit = form.unit.trim();
    if (!trimmedName || !trimmedUnit) {
      setModalError(t('catalogue.options.validation.nameUnitRequired'));
      return;
    }

    const trimmedPrice = form.price.trim();
    if (!trimmedPrice) {
      setModalError(t('catalogue.options.validation.priceRequired'));
      return;
    }
    const priceNum = Number(trimmedPrice);
    if (!Number.isInteger(priceNum) || priceNum < 0 || priceNum % 100 !== 0) {
      setModalError(t('catalogue.options.validation.priceStep'));
      return;
    }

    const durationNum = form.duration_minutes.trim() ? Number(form.duration_minutes.trim()) : 0;
    if (!Number.isInteger(durationNum) || durationNum < 0 || durationNum > 600) {
      setModalError(t('catalogue.options.validation.durationRange'));
      return;
    }

    const sortNum = form.sort_order.trim() ? Number(form.sort_order.trim()) : undefined;
    if (sortNum !== undefined && (!Number.isInteger(sortNum) || sortNum < 0)) {
      setModalError(t('catalogue.options.validation.sortOrderNonNegative'));
      return;
    }

    setModalError(null);
    submittingRef.current = true;

    try {
      if (modalMode === 'create') {
        const frName = form.frName.trim();
        const frUnit = form.frUnit.trim();
        const frTranslations =
          frName || frUnit
            ? {
                ...(frName ? { name: frName } : {}),
                ...(frUnit ? { unit: frUnit } : {}),
              }
            : undefined;

        await createMutation.mutateAsync({
          category_id: categoryId,
          name: trimmedName,
          price: priceNum,
          unit: trimmedUnit,
          duration_minutes: durationNum,
          is_active: form.is_active,
          ...(form.key.trim() ? { key: form.key.trim() } : {}),
          ...(frTranslations ? { translations: { fr: frTranslations } } : {}),
          ...(sortNum !== undefined ? { sort_order: sortNum } : {}),
        });
      } else if (editingOption) {
        const payload: UpdateCatalogOptionPayload = {};

        if (trimmedName !== editingOption.name) {
          payload.name = trimmedName;
        }
        if (priceNum !== editingOption.price) {
          payload.price = priceNum;
        }
        if (trimmedUnit !== editingOption.unit) {
          payload.unit = trimmedUnit;
        }
        if (durationNum !== (editingOption.duration_minutes ?? 0)) {
          payload.duration_minutes = durationNum;
        }
        if (form.is_active !== editingOption.is_active) {
          payload.is_active = form.is_active;
        }
        if (sortNum !== undefined && sortNum !== editingOption.sort_order) {
          payload.sort_order = sortNum;
        }
        if (form.key.trim() && form.key.trim() !== editingOption.key) {
          payload.key = form.key.trim();
        }

        const prevFrName = editingOption.translations?.fr?.name ?? '';
        const prevFrUnit = editingOption.translations?.fr?.unit ?? '';
        const nextFrName = form.frName.trim();
        const nextFrUnit = form.frUnit.trim();
        if (nextFrName !== prevFrName || nextFrUnit !== prevFrUnit) {
          payload.translations = {
            fr: {
              ...(nextFrName !== prevFrName ? { name: nextFrName } : {}),
              ...(nextFrUnit !== prevFrUnit ? { unit: nextFrUnit } : {}),
            },
          };
        }

        if (Object.keys(payload).length === 0) {
          closeModal();
          return;
        }

        await updateMutation.mutateAsync({ id: editingOption.id, payload });
      }
    } catch (err: unknown) {
      console.error('Option save failed:', err);
      const code = getApiErrorCode(err);

      if (code === 'option_not_found' || code === 'category_not_found') {
        setModalMode(null);
        setEditingOption(null);
        onToast(
          'error',
          err instanceof ApiError && err.message
            ? err.message
            : t('catalogue.options.notFoundRefresh')
        );
        void refetch();
      } else if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setModalError(t('catalogue.options.permissionDeniedManage'));
      } else if (err instanceof ApiError && err.status < 500 && err.message) {
        setModalError(err.message);
      } else {
        setModalError(t('catalogue.options.saveFailed'));
      }
      return;
    } finally {
      submittingRef.current = false;
    }

    const toastKey =
      modalMode === 'create'
        ? 'catalogue.options.createdToast'
        : 'catalogue.options.updatedToast';
    setModalMode(null);
    setEditingOption(null);
    onToast('success', t(toastKey, { name: trimmedName }));
  };

  const columns: ColumnDef<CatalogOption>[] = [
    {
      key: 'name',
      header: t('catalogue.options.columns.name'),
      render: (row) => (
        <div className="min-w-0 space-y-0.5">
          <span className="font-bold text-slate-900 dark:text-white text-xs block">
            {row.name}
          </span>
          {row.translations?.fr?.name && (
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              FR: {row.translations.fr.name}
            </span>
          )}
          <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 block">
            {row.key}
          </span>
        </div>
      ),
    },
    {
      key: 'price',
      header: t('catalogue.options.columns.price'),
      className: 'font-bold text-slate-900 dark:text-white tabular-nums',
      render: (row) => `+${formatCurrency(row.price)}`,
    },
    {
      key: 'unit',
      header: t('catalogue.options.columns.unit'),
      render: (row) => (
        <div className="text-xs">
          <span className="font-medium text-slate-700 dark:text-slate-200 block">{row.unit}</span>
          {row.translations?.fr?.unit && (
            <span className="text-[11px] text-slate-400 dark:text-slate-500 block">
              FR: {row.translations.fr.unit}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'duration_minutes',
      header: t('catalogue.options.columns.duration'),
      render: (row) => (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums">
          <Clock className="w-3.5 h-3.5 text-slate-400" />
          {t('catalogue.options.minutesPlus', { min: row.duration_minutes })}
        </span>
      ),
    },
    {
      key: 'is_active',
      header: t('catalogue.options.columns.active'),
      render: (row) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void handleToggleActive(row);
          }}
          disabled={togglingId === row.id}
          role="switch"
          aria-checked={row.is_active}
          aria-label={t('catalogue.options.toggleAria', { name: row.name })}
          className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
            row.is_active ? 'bg-[#38B449]' : 'bg-slate-300 dark:bg-slate-600'
          }`}
        >
          <span
            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
              row.is_active ? 'translate-x-4.5' : 'translate-x-1'
            }`}
          />
        </button>
      ),
    },
    {
      key: 'actions',
      header: t('catalogue.options.columns.actions'),
      align: 'right',
      render: (row) => (
        <div
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center justify-end gap-1.5"
        >
          <button
            type="button"
            onClick={() => onOpenHistory('option', row.id)}
            title={t('catalogue.options.viewHistoryTitle')}
            aria-label={t('catalogue.options.viewHistoryAria')}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <History className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => openEditModal(row)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <Pencil className="w-3 h-3" />
            <span>{t('common.edit')}</span>
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <DataTable<CatalogOption>
        data={options}
        columns={columns}
        keyExtractor={(row) => row.id}
        onRowClick={openEditModal}
        headerControl={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {categoryName
                  ? t('catalogue.options.heading', { trade: categoryName })
                  : t('catalogue.options.defaultHeading')}
              </h3>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t(
                  options.length === 1
                    ? 'catalogue.options.countSingle'
                    : 'catalogue.options.countPlural',
                  { count: options.length }
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-gradient hover:opacity-95 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('catalogue.options.addOption')}</span>
            </button>
          </div>
        }
        isLoading={isLoading}
        loadingMessage={t('catalogue.options.loading')}
        isError={isError}
        errorMessage={
          error instanceof ApiError && (error.status === 401 || error.status === 403)
            ? t('catalogue.options.permissionDeniedView')
            : t('catalogue.options.loadFailed')
        }
        onRetry={() => void refetch()}
        emptyTitle={t('catalogue.options.emptyTitle')}
        emptyMessage={t('catalogue.options.emptyMessage')}
        emptyIcon={<ListPlus className="w-7 h-7 text-slate-400 dark:text-slate-500" />}
      />

      {/* Create / Edit Option Modal */}
      <AnimatePresence>
        {modalMode && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={closeModal}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
              aria-hidden="true"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-lg my-auto max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800"
            >
              <div className="px-6 py-4 bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#EAF7EC] dark:bg-emerald-950/40 text-[#38B449] dark:text-emerald-400 border border-[#38B449]/20 dark:border-emerald-800/40 flex items-center justify-center shrink-0">
                    <ListPlus className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {modalMode === 'create'
                        ? t('catalogue.options.addOptionTitle')
                        : t('catalogue.options.editOptionTitle', {
                            name: editingOption?.name ?? '',
                          })}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {t('catalogue.options.modalSubtitle')}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={isSubmitting}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors cursor-pointer disabled:opacity-50"
                  aria-label={t('catalogue.packages.closeModalAria')}
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                {modalError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 flex items-start gap-2 text-rose-700 dark:text-rose-300 text-xs font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                    <span>{modalError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="opt-name-en"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {t('catalogue.options.fields.nameEn')} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="opt-name-en"
                      type="text"
                      disabled={isSubmitting}
                      value={form.name}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, name: e.target.value }));
                        if (modalError) setModalError(null);
                      }}
                      placeholder={t('catalogue.options.fields.nameEnPlaceholder')}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="opt-name-fr"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {t('catalogue.options.fields.nameFr')}
                    </label>
                    <input
                      id="opt-name-fr"
                      type="text"
                      disabled={isSubmitting}
                      value={form.frName}
                      onChange={(e) => setForm((prev) => ({ ...prev, frName: e.target.value }))}
                      placeholder={t('catalogue.options.fields.nameFrPlaceholder')}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="opt-price"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {t('catalogue.options.fields.price')} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="opt-price"
                      type="number"
                      min={0}
                      step={100}
                      disabled={isSubmitting}
                      value={form.price}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, price: e.target.value }));
                        if (modalError) setModalError(null);
                      }}
                      className="w-full px-3 py-2 text-sm tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="opt-duration"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {t('catalogue.options.fields.duration')}
                    </label>
                    <input
                      id="opt-duration"
                      type="number"
                      min={0}
                      max={600}
                      step={1}
                      disabled={isSubmitting}
                      value={form.duration_minutes}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, duration_minutes: e.target.value }));
                        if (modalError) setModalError(null);
                      }}
                      className="w-full px-3 py-2 text-sm tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="opt-unit-en"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {t('catalogue.options.fields.unitEn')} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="opt-unit-en"
                      type="text"
                      disabled={isSubmitting}
                      value={form.unit}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, unit: e.target.value }));
                        if (modalError) setModalError(null);
                      }}
                      placeholder={t('catalogue.options.fields.unitEnPlaceholder')}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="opt-unit-fr"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {t('catalogue.options.fields.unitFr')}
                    </label>
                    <input
                      id="opt-unit-fr"
                      type="text"
                      disabled={isSubmitting}
                      value={form.frUnit}
                      onChange={(e) => setForm((prev) => ({ ...prev, frUnit: e.target.value }))}
                      placeholder={t('catalogue.options.fields.unitFrPlaceholder')}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="opt-key"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {t('catalogue.options.fields.keyOptional')}
                    </label>
                    <input
                      id="opt-key"
                      type="text"
                      disabled={isSubmitting}
                      value={form.key}
                      onChange={(e) => setForm((prev) => ({ ...prev, key: e.target.value }))}
                      placeholder={t('catalogue.options.fields.keyPlaceholder')}
                      className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="opt-sort"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {t('catalogue.options.fields.sortOrder')}
                    </label>
                    <input
                      id="opt-sort"
                      type="number"
                      min={0}
                      step={1}
                      disabled={isSubmitting}
                      value={form.sort_order}
                      onChange={(e) => setForm((prev) => ({ ...prev, sort_order: e.target.value }))}
                      className="w-full px-3 py-2 text-sm tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449]"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    disabled={isSubmitting}
                    onChange={(e) => setForm((prev) => ({ ...prev, is_active: e.target.checked }))}
                    className="h-4 w-4 rounded border-slate-300 text-[#38B449] focus:ring-[#38B449]"
                  />
                  <span>{t('catalogue.options.fields.activeCheckbox')}</span>
                </label>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={closeModal}
                    className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/70 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 text-xs font-bold text-white bg-brand-gradient hover:opacity-95 rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {modalMode === 'create'
                        ? t('catalogue.options.createButton')
                        : t('catalogue.options.saveButton')}
                    </span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
