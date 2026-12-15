import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  History,
  Loader2,
  Pencil,
  Plus,
  Wrench,
  X,
} from 'lucide-react';
import { ApiError, getApiErrorCode } from '../../../api/apiUtils';
import { DataTable, type ColumnDef } from '../../../components/DataTable';
import { StatusBadge } from '../../../components/StatusBadge';
import type {
  CatalogChangeEntity,
  CatalogService,
  PackageSize,
  ServicePriceType,
  ServiceTier,
  UpdateCatalogServicePayload,
} from '../catalogue.types';
import {
  useCatalogServicesQuery,
  useCreateCatalogServiceMutation,
  useUpdateCatalogServiceMutation,
} from '../hooks/useCatalogue';

interface ServicesTabProps {
  categoryId: string;
  categoryName: string;
  isActiveFilter?: boolean;
  onOpenHistory: (entity: CatalogChangeEntity, entityId: string) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

const SIZE_ORDER: PackageSize[] = ['short', 'standard', 'extended'];
const SIZE_LABELS: Record<PackageSize, string> = {
  short: 'Short',
  standard: 'Standard',
  extended: 'Extended',
};

const PRICE_TYPE_BADGE: Record<
  ServicePriceType,
  { label: string; variant: 'success' | 'warning' | 'danger' }
> = {
  package: { label: 'Package', variant: 'success' },
  quote: { label: 'On quote', variant: 'warning' },
  express: { label: 'Express', variant: 'danger' },
};

interface ServiceFormState {
  key: string;
  name: string;
  frName: string;
  quantity_unit: string;
  frQuantityUnit: string;
  price_type: ServicePriceType;
  description: string;
  sort_order: string;
  is_active: boolean;
  enabledTiers: Record<PackageSize, boolean>;
  tierMax: Record<PackageSize, string>;
}

const INITIAL_FORM: ServiceFormState = {
  key: '',
  name: '',
  frName: '',
  quantity_unit: '',
  frQuantityUnit: '',
  price_type: 'package',
  description: '',
  sort_order: '1',
  is_active: true,
  enabledTiers: { short: true, standard: false, extended: false },
  tierMax: { short: '1', standard: '3', extended: '5' },
};

function buildTiersFromForm(form: ServiceFormState): { tiers: ServiceTier[]; error: string | null } {
  if (form.price_type === 'quote') {
    const qty = Number(form.tierMax.short.trim() || '1');
    if (!Number.isInteger(qty) || qty < 1) {
      return { tiers: [], error: 'On-quote services require a single Short tier with max quantity >= 1.' };
    }
    return { tiers: [{ size: 'short', max_quantity: qty }], error: null };
  }

  const tiers: ServiceTier[] = [];
  for (const size of SIZE_ORDER) {
    if (!form.enabledTiers[size]) continue;
    const qty = Number(form.tierMax[size].trim());
    if (!Number.isInteger(qty) || qty < 1) {
      return {
        tiers: [],
        error: `${SIZE_LABELS[size]} tier max quantity must be a whole number of at least 1.`,
      };
    }
    tiers.push({ size, max_quantity: qty });
  }

  if (tiers.length === 0) {
    return { tiers: [], error: 'Select at least one package tier.' };
  }

  for (let i = 1; i < tiers.length; i++) {
    if (tiers[i].max_quantity <= tiers[i - 1].max_quantity) {
      return {
        tiers: [],
        error: `${SIZE_LABELS[tiers[i].size]} max quantity must be strictly greater than ${SIZE_LABELS[tiers[i - 1].size]}.`,
      };
    }
  }

  return { tiers, error: null };
}

function areTiersEqual(a: ServiceTier[], b: ServiceTier[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((tier, idx) => tier.size === b[idx]?.size && tier.max_quantity === b[idx]?.max_quantity);
}

/**
 * Catalogue services tab (`GET / POST / PATCH /admin/catalog/services`).
 */
export const ServicesTab: React.FC<ServicesTabProps> = ({
  categoryId,
  categoryName,
  isActiveFilter,
  onOpenHistory,
  onToast,
}) => {
  const { data: services = [], isLoading, isError, error, refetch } = useCatalogServicesQuery(
    { categoryId, isActive: isActiveFilter },
    Boolean(categoryId)
  );

  const createMutation = useCreateCatalogServiceMutation();
  const updateMutation = useUpdateCatalogServiceMutation();

  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingService, setEditingService] = useState<CatalogService | null>(null);
  const [form, setForm] = useState<ServiceFormState>(INITIAL_FORM);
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
        setEditingService(null);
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
    setEditingService(null);
    setForm({
      ...INITIAL_FORM,
      sort_order: String(services.length + 1),
    });
    setModalError(null);
    setModalMode('create');
  };

  const openEditModal = (svc: CatalogService) => {
    const enabledTiers: Record<PackageSize, boolean> = {
      short: false,
      standard: false,
      extended: false,
    };
    const tierMax: Record<PackageSize, string> = {
      short: '1',
      standard: '3',
      extended: '5',
    };
    for (const tier of svc.tiers || []) {
      enabledTiers[tier.size] = true;
      tierMax[tier.size] = String(tier.max_quantity);
    }

    setEditingService(svc);
    setForm({
      key: svc.key || '',
      name: svc.name || '',
      frName: svc.translations?.fr?.name || '',
      quantity_unit: svc.quantity_unit || '',
      frQuantityUnit: svc.translations?.fr?.quantity_unit || '',
      price_type: svc.price_type || 'package',
      description: svc.description || '',
      sort_order: String(svc.sort_order ?? 1),
      is_active: svc.is_active,
      enabledTiers,
      tierMax,
    });
    setModalError(null);
    setModalMode('edit');
  };

  const closeModal = () => {
    if (isSubmitting) return;
    setModalMode(null);
    setEditingService(null);
    setModalError(null);
  };

  const handleToggleActive = async (svc: CatalogService) => {
    if (togglingId) return;
    setTogglingId(svc.id);
    try {
      await updateMutation.mutateAsync({
        id: svc.id,
        payload: { is_active: !svc.is_active },
      });
      onToast(
        'success',
        `"${svc.name}" ${svc.is_active ? 'hidden from clients' : 'activated'}.`
      );
    } catch {
      onToast('error', 'Unable to update service status right now.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalMode || submittingRef.current) return;

    const trimmedName = form.name.trim();
    const trimmedUnit = form.quantity_unit.trim();
    if (!trimmedName || !trimmedUnit) {
      setModalError('English service name and quantity unit are required.');
      return;
    }

    const { tiers, error: tierError } = buildTiersFromForm(form);
    if (tierError) {
      setModalError(tierError);
      return;
    }

    const sortNum = form.sort_order.trim() ? Number(form.sort_order.trim()) : undefined;
    if (sortNum !== undefined && (!Number.isInteger(sortNum) || sortNum < 0)) {
      setModalError('Sort order must be a non-negative whole number.');
      return;
    }

    setModalError(null);
    submittingRef.current = true;

    try {
      if (modalMode === 'create') {
        const frName = form.frName.trim();
        const frUnit = form.frQuantityUnit.trim();
        const frTranslations =
          frName || frUnit
            ? {
                ...(frName ? { name: frName } : {}),
                ...(frUnit ? { quantity_unit: frUnit } : {}),
              }
            : undefined;

        await createMutation.mutateAsync({
          category_id: categoryId,
          name: trimmedName,
          quantity_unit: trimmedUnit,
          tiers,
          price_type: form.price_type,
          is_active: form.is_active,
          ...(form.key.trim() ? { key: form.key.trim() } : {}),
          ...(frTranslations ? { translations: { fr: frTranslations } } : {}),
          ...(form.description.trim() ? { description: form.description.trim() } : {}),
          ...(sortNum !== undefined ? { sort_order: sortNum } : {}),
        });
      } else if (editingService) {
        const payload: UpdateCatalogServicePayload = {};

        if (trimmedName !== editingService.name) {
          payload.name = trimmedName;
        }
        if (trimmedUnit !== editingService.quantity_unit) {
          payload.quantity_unit = trimmedUnit;
        }
        if (form.price_type !== editingService.price_type) {
          payload.price_type = form.price_type;
        }
        if (!areTiersEqual(tiers, editingService.tiers || [])) {
          payload.tiers = tiers;
        }

        const nextDescription = form.description.trim() || null;
        if (nextDescription !== (editingService.description ?? null)) {
          payload.description = nextDescription;
        }
        if (form.is_active !== editingService.is_active) {
          payload.is_active = form.is_active;
        }
        if (sortNum !== undefined && sortNum !== editingService.sort_order) {
          payload.sort_order = sortNum;
        }
        if (form.key.trim() && form.key.trim() !== editingService.key) {
          payload.key = form.key.trim();
        }

        const prevFrName = editingService.translations?.fr?.name ?? '';
        const prevFrUnit = editingService.translations?.fr?.quantity_unit ?? '';
        const nextFrName = form.frName.trim();
        const nextFrUnit = form.frQuantityUnit.trim();
        if (nextFrName !== prevFrName || nextFrUnit !== prevFrUnit) {
          payload.translations = {
            fr: {
              ...(nextFrName !== prevFrName ? { name: nextFrName } : {}),
              ...(nextFrUnit !== prevFrUnit ? { quantity_unit: nextFrUnit } : {}),
            },
          };
        }

        if (Object.keys(payload).length === 0) {
          closeModal();
          return;
        }

        await updateMutation.mutateAsync({ id: editingService.id, payload });
      }
    } catch (err: unknown) {
      console.error('Service save failed:', err);
      const code = getApiErrorCode(err);

      if (code === 'service_not_found' || code === 'category_not_found') {
        setModalMode(null);
        setEditingService(null);
        onToast(
          'error',
          err instanceof ApiError && err.message
            ? err.message
            : 'Service or trade could not be found. List refreshed.'
        );
        void refetch();
      } else if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setModalError('You do not have permission to manage catalogue services.');
      } else if (err instanceof ApiError && err.status < 500 && err.message) {
        setModalError(err.message);
      } else {
        setModalError('Unable to save service right now. Please try again.');
      }
      return;
    } finally {
      submittingRef.current = false;
    }

    const actionVerb = modalMode === 'create' ? 'created' : 'updated';
    setModalMode(null);
    setEditingService(null);
    onToast('success', `Service "${trimmedName}" ${actionVerb}.`);
  };

  const columns: ColumnDef<CatalogService>[] = [
    {
      key: 'name',
      header: 'Service (EN / FR)',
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
      key: 'price_type',
      header: 'Type',
      render: (row) => {
        const meta = PRICE_TYPE_BADGE[row.price_type] ?? PRICE_TYPE_BADGE.package;
        return (
          <StatusBadge label={meta.label} variant={meta.variant} shape="pill" uppercase={false} />
        );
      },
    },
    {
      key: 'quantity_unit',
      header: 'Unit',
      render: (row) => (
        <div className="text-xs">
          <span className="font-medium text-slate-700 dark:text-slate-200 block">
            {row.quantity_unit}
          </span>
          {row.translations?.fr?.quantity_unit && (
            <span className="text-[11px] text-slate-400 dark:text-slate-500 block">
              FR: {row.translations.fr.quantity_unit}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'tiers',
      header: 'Package Tiers',
      render: (row) => (
        <div className="flex flex-wrap gap-1.5">
          {(row.tiers || []).map((t) => (
            <span
              key={t.size}
              className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-semibold tabular-nums border border-slate-200/70 dark:border-slate-700"
            >
              {SIZE_LABELS[t.size] ?? t.size} ≤ {t.max_quantity}
            </span>
          ))}
        </div>
      ),
    },
    {
      key: 'is_active',
      header: 'Active',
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
          aria-label={`Toggle ${row.name} active`}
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
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center justify-end gap-1.5"
        >
          <button
            type="button"
            onClick={() => onOpenHistory('service', row.id)}
            title="View service change history"
            aria-label="View service history"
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
            <span>Edit</span>
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <DataTable<CatalogService>
        data={services}
        columns={columns}
        keyExtractor={(row) => row.id}
        onRowClick={openEditModal}
        headerControl={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {categoryName ? `${categoryName}: services` : 'Services'}
              </h3>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {services.length} {services.length === 1 ? 'service' : 'services'} in this trade
              </span>
            </div>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-gradient hover:opacity-95 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Service</span>
            </button>
          </div>
        }
        isLoading={isLoading}
        loadingMessage="Loading catalogue services..."
        isError={isError}
        errorMessage={
          error instanceof ApiError && (error.status === 401 || error.status === 403)
            ? 'You do not have permission to view catalogue services.'
            : 'Unable to load services right now. Please try again.'
        }
        onRetry={() => void refetch()}
        emptyTitle="No services found"
        emptyMessage="Add services to define what clients can order inside this trade."
        emptyIcon={<Wrench className="w-7 h-7 text-slate-400 dark:text-slate-500" />}
      />

      {/* Create / Edit Service Modal */}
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
              className="relative z-10 w-full max-w-2xl my-auto max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800"
            >
              <div className="px-6 py-4 bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#EAF7EC] dark:bg-emerald-950/40 text-[#38B449] dark:text-emerald-400 border border-[#38B449]/20 dark:border-emerald-800/40 flex items-center justify-center shrink-0">
                    <Wrench className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {modalMode === 'create' ? 'Add Service' : `Edit ${editingService?.name}`}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      Configure bilingual labels, pricing type, and package size tiers
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={isSubmitting}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors cursor-pointer disabled:opacity-50"
                  aria-label="Close modal"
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
                      htmlFor="svc-name-en"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Name (EN) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="svc-name-en"
                      type="text"
                      disabled={isSubmitting}
                      value={form.name}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, name: e.target.value }));
                        if (modalError) setModalError(null);
                      }}
                      placeholder="e.g. Small leak"
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="svc-name-fr"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Name (FR translation)
                    </label>
                    <input
                      id="svc-name-fr"
                      type="text"
                      disabled={isSubmitting}
                      value={form.frName}
                      onChange={(e) => setForm((prev) => ({ ...prev, frName: e.target.value }))}
                      placeholder="e.g. Petite fuite"
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="svc-unit-en"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Quantity unit (EN) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="svc-unit-en"
                      type="text"
                      disabled={isSubmitting}
                      value={form.quantity_unit}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, quantity_unit: e.target.value }));
                        if (modalError) setModalError(null);
                      }}
                      placeholder="e.g. leak point"
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="svc-unit-fr"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Quantity unit (FR translation)
                    </label>
                    <input
                      id="svc-unit-fr"
                      type="text"
                      disabled={isSubmitting}
                      value={form.frQuantityUnit}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, frQuantityUnit: e.target.value }))
                      }
                      placeholder="e.g. point de fuite"
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="svc-price-type"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Pricing type
                    </label>
                    <select
                      id="svc-price-type"
                      disabled={isSubmitting}
                      value={form.price_type}
                      onChange={(e) => {
                        const nextType = e.target.value as ServicePriceType;
                        setForm((prev) => ({
                          ...prev,
                          price_type: nextType,
                          enabledTiers:
                            nextType === 'quote'
                              ? { short: true, standard: false, extended: false }
                              : prev.enabledTiers,
                        }));
                        if (modalError) setModalError(null);
                      }}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449]"
                    >
                      <option value="package">Package (by client quantity)</option>
                      <option value="quote">On quote (Short diagnosis visit)</option>
                      <option value="express">AWO Express</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="svc-key"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        Key (optional)
                      </label>
                      <input
                        id="svc-key"
                        type="text"
                        disabled={isSubmitting}
                        value={form.key}
                        onChange={(e) => setForm((prev) => ({ ...prev, key: e.target.value }))}
                        placeholder="auto-generated"
                        className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="svc-sort"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        Sort order
                      </label>
                      <input
                        id="svc-sort"
                        type="number"
                        min={0}
                        step={1}
                        disabled={isSubmitting}
                        value={form.sort_order}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, sort_order: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-sm tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449]"
                      />
                    </div>
                  </div>
                </div>

                {/* Package Size Tiers */}
                <div className="space-y-2 p-4 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Package Tiers (Max quantity per size) <span className="text-rose-500">*</span>
                    </span>
                    {form.price_type === 'quote' && (
                      <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                        On-quote services use Short tier only
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {SIZE_ORDER.map((size) => {
                      const disabledForQuote = form.price_type === 'quote' && size !== 'short';
                      const isEnabled = form.enabledTiers[size] && !disabledForQuote;

                      return (
                        <div
                          key={size}
                          className={`p-3 rounded-xl border transition-colors space-y-2 ${
                            isEnabled
                              ? 'bg-white dark:bg-slate-900 border-[#38B449]/50 dark:border-emerald-700/60'
                              : 'bg-slate-100/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-70'
                          }`}
                        >
                          <label className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isEnabled}
                              disabled={isSubmitting || disabledForQuote}
                              onChange={(e) => {
                                setForm((prev) => ({
                                  ...prev,
                                  enabledTiers: {
                                    ...prev.enabledTiers,
                                    [size]: e.target.checked,
                                  },
                                }));
                                if (modalError) setModalError(null);
                              }}
                              className="h-4 w-4 rounded border-slate-300 text-[#38B449] focus:ring-[#38B449]"
                            />
                            <span>{SIZE_LABELS[size]}</span>
                          </label>
                          <input
                            aria-label={`${SIZE_LABELS[size]} max quantity`}
                            type="number"
                            min={1}
                            step={1}
                            disabled={isSubmitting || !isEnabled}
                            value={form.tierMax[size]}
                            onChange={(e) => {
                              setForm((prev) => ({
                                ...prev,
                                tierMax: { ...prev.tierMax, [size]: e.target.value },
                              }));
                              if (modalError) setModalError(null);
                            }}
                            placeholder="Max units"
                            className="w-full px-2.5 py-1.5 text-sm tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white disabled:opacity-50"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="svc-desc"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Description (optional)
                  </label>
                  <textarea
                    id="svc-desc"
                    rows={2}
                    disabled={isSubmitting}
                    value={form.description}
                    onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Short client-facing note if needed"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white resize-none focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449]"
                  />
                </div>

                <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    disabled={isSubmitting}
                    onChange={(e) => setForm((prev) => ({ ...prev, is_active: e.target.checked }))}
                    className="h-4 w-4 rounded border-slate-300 text-[#38B449] focus:ring-[#38B449]"
                  />
                  <span>Active (visible to clients)</span>
                </label>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={closeModal}
                    className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/70 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Cancel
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
                    <span>{modalMode === 'create' ? 'Create Service' : 'Save Service'}</span>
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
