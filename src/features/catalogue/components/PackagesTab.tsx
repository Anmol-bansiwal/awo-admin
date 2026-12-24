import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  History,
  Info,
  Layers,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import { ApiError, getApiErrorCode } from '../../../api/apiUtils';
import { AwoLoader } from '../../../components/AwoLoader';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { StatusBadge } from '../../../components/StatusBadge';
import { formatCurrency } from '../../../utils/formatters';
import { useTranslation, type TranslationKey } from '../../../i18n';
import type {
  CatalogChangeEntity,
  CatalogPackage,
  PackageSize,
  UpdateCatalogPackagePayload,
} from '../catalogue.types';
import {
  useCatalogPackagesQuery,
  useCreateCatalogPackageMutation,
  useUpdateCatalogPackageMutation,
} from '../hooks/useCatalogue';
import { useAdminSettingsQuery } from '../../settings/hooks/useSettings';

interface PackagesTabProps {
  categoryId: string;
  categoryName: string;
  isActiveFilter?: boolean;
  onOpenHistory: (entity: CatalogChangeEntity, entityId: string) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

const SIZE_ORDER: PackageSize[] = ['short', 'standard', 'extended'];

const SIZE_LABEL_KEYS: Record<PackageSize, TranslationKey> = {
  short: 'catalogue.sizes.short',
  standard: 'catalogue.sizes.standard',
  extended: 'catalogue.sizes.extended',
};

interface PackageFormState {
  size: PackageSize;
  duration_minutes: string;
  floor_price: string;
  verified_min: string;
  recommended_verified: string;
  verified_max: string;
  recommended_confirmed: string;
  confirmed_max: string;
  recommended_expert: string;
  expert_max: string;
  is_active: boolean;
}

const DEFAULT_CREATE_FORM: PackageFormState = {
  size: 'short',
  duration_minutes: '60',
  floor_price: '5000',
  verified_min: '6000',
  recommended_verified: '6500',
  verified_max: '7000',
  recommended_confirmed: '7500',
  confirmed_max: '8500',
  recommended_expert: '9000',
  expert_max: '10000',
  is_active: true,
};

function formatPrice(amount: number, _lang?: string): string {
  void _lang;
  return formatCurrency(amount);
}

function validateNumericInputs(
  form: PackageFormState,
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string
): string | null {
  const fields: [string, string][] = [
    [t('catalogue.packages.validation.durationLabel'), form.duration_minutes],
    [t('catalogue.packages.validation.floorPriceLabel'), form.floor_price],
    [t('catalogue.packages.validation.verifiedMinLabel'), form.verified_min],
    [t('catalogue.packages.validation.verifiedRecLabel'), form.recommended_verified],
    [t('catalogue.packages.validation.verifiedMaxLabel'), form.verified_max],
    [t('catalogue.packages.validation.confirmedRecLabel'), form.recommended_confirmed],
    [t('catalogue.packages.validation.confirmedMaxLabel'), form.confirmed_max],
    [t('catalogue.packages.validation.expertRecLabel'), form.recommended_expert],
    [t('catalogue.packages.validation.expertMaxLabel'), form.expert_max],
  ];

  for (const [label, raw] of fields) {
    const trimmed = raw.trim();
    if (!trimmed) return t('catalogue.packages.validation.required', { label });
    const num = Number(trimmed);
    if (!Number.isFinite(num)) return t('catalogue.packages.validation.invalidNumber', { label });
  }
  return null;
}

const FloorInfoBadge: React.FC = () => {
  const { t } = useTranslation();
  const tooltip = t('catalogue.packages.floorTooltip');
  return (
    <span className="relative inline-flex items-center group/info align-middle">
      <button
        type="button"
        tabIndex={0}
        aria-label={tooltip}
        title={tooltip}
        className="inline-flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 focus:outline-none focus:text-[#38B449] cursor-help"
      >
        <Info className="w-3.5 h-3.5" />
      </button>
      <span
        role="tooltip"
        className="pointer-events-none opacity-0 group-hover/info:opacity-100 group-focus-within/info:opacity-100 transition-opacity duration-150 absolute left-1/2 -translate-x-1/2 bottom-full mb-1.5 w-56 px-2.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-[11px] font-medium leading-snug shadow-lg border border-slate-700 z-30 text-center"
      >
        {tooltip}
      </span>
    </span>
  );
};

const PriceBandBar: React.FC<{ pkg: CatalogPackage }> = ({ pkg }) => {
  const { t, lang } = useTranslation();
  const minBound = pkg.floor_price;
  const maxBound = Math.max(pkg.expert_max, minBound + 100);
  const totalSpan = Math.max(1, maxBound - minBound);
  const pct = (value: number) =>
    Math.min(100, Math.max(0, ((value - minBound) / totalSpan) * 100));

  const floorGapWidth = pct(pkg.verified_min);
  const verifiedWidth = Math.max(0, pct(pkg.verified_max) - pct(pkg.verified_min));
  const confirmedWidth = Math.max(0, pct(pkg.confirmed_max) - pct(pkg.verified_max));
  const expertWidth = Math.max(0, pct(pkg.expert_max) - pct(pkg.confirmed_max));

  const verifiedLabel = t('providers.levels.verified');
  const confirmedLabel = t('providers.levels.confirmed');
  const expertLabel = t('providers.levels.expert');

  return (
    <div className="mb-3 pt-1 space-y-1.5">
      <div className="relative h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-visible flex">
        {floorGapWidth > 0 && (
          <div
            style={{ width: `${floorGapWidth}%` }}
            title={t('catalogue.packages.floorBufferTooltip', {
              min: formatPrice(pkg.floor_price, lang),
              max: formatPrice(pkg.verified_min, lang),
            })}
            className="h-full bg-slate-200/80 dark:bg-slate-700/70 rounded-l-full"
          />
        )}
        <div
          style={{ width: `${verifiedWidth}%` }}
          title={t('catalogue.packages.levelRangeTooltip', {
            level: verifiedLabel,
            min: formatPrice(pkg.verified_min, lang),
            max: formatPrice(pkg.verified_max, lang),
          })}
          className={`h-full bg-sky-400/90 dark:bg-sky-500/85 ${
            floorGapWidth === 0 ? 'rounded-l-full' : ''
          }`}
        />
        <div
          style={{ width: `${confirmedWidth}%` }}
          title={t('catalogue.packages.levelRangeTooltip', {
            level: confirmedLabel,
            min: formatPrice(pkg.verified_max, lang),
            max: formatPrice(pkg.confirmed_max, lang),
          })}
          className="h-full bg-indigo-400/90 dark:bg-indigo-500/85"
        />
        <div
          style={{ width: `${expertWidth}%` }}
          title={t('catalogue.packages.levelRangeTooltip', {
            level: expertLabel,
            min: formatPrice(pkg.confirmed_max, lang),
            max: formatPrice(pkg.expert_max, lang),
          })}
          className="h-full bg-purple-400/90 dark:bg-purple-500/85 rounded-r-full"
        />

        {/* Recommended Price Markers */}
        <span
          style={{ left: `${pct(pkg.recommended_verified)}%` }}
          title={t('catalogue.packages.recommendedTooltip', {
            level: verifiedLabel,
            price: formatPrice(pkg.recommended_verified, lang),
          })}
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-white dark:bg-slate-900 border-2 border-sky-600 shadow-xs"
        />
        <span
          style={{ left: `${pct(pkg.recommended_confirmed)}%` }}
          title={t('catalogue.packages.recommendedTooltip', {
            level: confirmedLabel,
            price: formatPrice(pkg.recommended_confirmed, lang),
          })}
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-white dark:bg-slate-900 border-2 border-indigo-600 shadow-xs"
        />
        <span
          style={{ left: `${pct(pkg.recommended_expert)}%` }}
          title={t('catalogue.packages.recommendedTooltip', {
            level: expertLabel,
            price: formatPrice(pkg.recommended_expert, lang),
          })}
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-white dark:bg-slate-900 border-2 border-purple-600 shadow-xs"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400 dark:text-slate-500 tabular-nums">
        <span>{t('catalogue.packages.floorLabel', { price: formatPrice(pkg.floor_price, lang) })}</span>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-sky-500" /> {verifiedLabel}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-indigo-500" /> {confirmedLabel}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-purple-500" /> {expertLabel}
          </span>
          <span className="hidden sm:inline">{t('catalogue.packages.dotsRecommended')}</span>
        </div>
        <span>{t('catalogue.packages.maxLabel', { price: formatPrice(pkg.expert_max, lang) })}</span>
      </div>
    </div>
  );
};

/**
 * Packages and level price-ranges management tab for a selected trade.
 * Stacks packages vertically (`Short`, `Standard`, `Extended`) with a 3-row level table.
 */
export const PackagesTab: React.FC<PackagesTabProps> = ({
  categoryId,
  categoryName,
  isActiveFilter,
  onOpenHistory,
  onToast,
}) => {
  const { t, lang } = useTranslation();
  const { data: packages = [], isLoading, isError, error, refetch } = useCatalogPackagesQuery(
    { categoryId, isActive: isActiveFilter },
    Boolean(categoryId)
  );
  // Fetch full unfiltered list for missing-size calculation when creating
  const { data: allCategoryPackages = [] } = useCatalogPackagesQuery(
    { categoryId },
    Boolean(categoryId)
  );
  const { data: adminSettings = [] } = useAdminSettingsQuery();
  const minPackagePrice =
    adminSettings.find((s) => s.key === 'pricing.min_package_price')?.value ?? 5000;

  const createMutation = useCreateCatalogPackageMutation();
  const updateMutation = useUpdateCatalogPackageMutation();

  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingPkg, setEditingPkg] = useState<CatalogPackage | null>(null);
  const [form, setForm] = useState<PackageFormState>(DEFAULT_CREATE_FORM);
  const [modalError, setModalError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<CatalogPackage | null>(null);
  const [pendingModalSubmit, setPendingModalSubmit] = useState<boolean>(false);
  const submittingRef = useRef(false);

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  useEffect(() => {
    if (!modalMode) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting && !pendingModalSubmit) {
        setModalMode(null);
        setEditingPkg(null);
        setModalError(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalMode, isSubmitting, pendingModalSubmit]);

  const sortedPackages = [...packages].sort(
    (a, b) => SIZE_ORDER.indexOf(a.size) - SIZE_ORDER.indexOf(b.size)
  );
  const existingSizes = new Set(allCategoryPackages.map((p) => p.size));
  const missingSizes = SIZE_ORDER.filter((s) => !existingSizes.has(s));

  const openCreateModal = () => {
    const firstMissing = missingSizes[0] ?? 'short';
    setEditingPkg(null);
    setForm({
      ...DEFAULT_CREATE_FORM,
      size: firstMissing,
      floor_price: String(minPackagePrice),
    });
    setModalError(null);
    setModalMode('create');
  };

  const openEditModal = (pkg: CatalogPackage) => {
    setEditingPkg(pkg);
    setForm({
      size: pkg.size,
      duration_minutes: String(pkg.duration_minutes),
      floor_price: String(pkg.floor_price),
      verified_min: String(pkg.verified_min),
      recommended_verified: String(pkg.recommended_verified),
      verified_max: String(pkg.verified_max),
      recommended_confirmed: String(pkg.recommended_confirmed),
      confirmed_max: String(pkg.confirmed_max),
      recommended_expert: String(pkg.recommended_expert),
      expert_max: String(pkg.expert_max),
      is_active: pkg.is_active,
    });
    setModalError(null);
    setModalMode('edit');
  };

  const closeModal = () => {
    if (isSubmitting) return;
    setModalMode(null);
    setEditingPkg(null);
    setModalError(null);
    setPendingModalSubmit(false);
  };

  const executeToggleActive = async (pkg: CatalogPackage, nextActive: boolean) => {
    if (togglingId) return;
    setTogglingId(pkg.id);
    try {
      await updateMutation.mutateAsync({
        id: pkg.id,
        payload: { is_active: nextActive },
      });
      onToast(
        'success',
        t(nextActive ? 'catalogue.packages.activatedToast' : 'catalogue.packages.deactivatedToast', {
          size: t(SIZE_LABEL_KEYS[pkg.size]),
        })
      );
    } catch (err) {
      if (err instanceof ApiError && err.status < 500 && err.message) {
        onToast('error', err.message);
      } else {
        onToast('error', t('catalogue.packages.statusUpdateFailed'));
      }
    } finally {
      setTogglingId(null);
      setDeactivateTarget(null);
    }
  };

  const handleToggleSwitch = (pkg: CatalogPackage) => {
    if (pkg.is_active) {
      setDeactivateTarget(pkg);
    } else {
      void executeToggleActive(pkg, true);
    }
  };

  const executeSaveForm = async () => {
    if (!modalMode || submittingRef.current) return;

    setModalError(null);
    submittingRef.current = true;

    try {
      if (modalMode === 'create') {
        await createMutation.mutateAsync({
          category_id: categoryId,
          size: form.size,
          duration_minutes: Number(form.duration_minutes.trim()),
          floor_price: Number(form.floor_price.trim()),
          verified_min: Number(form.verified_min.trim()),
          recommended_verified: Number(form.recommended_verified.trim()),
          verified_max: Number(form.verified_max.trim()),
          recommended_confirmed: Number(form.recommended_confirmed.trim()),
          confirmed_max: Number(form.confirmed_max.trim()),
          recommended_expert: Number(form.recommended_expert.trim()),
          expert_max: Number(form.expert_max.trim()),
          is_active: form.is_active,
        });
      } else if (editingPkg) {
        const diff: UpdateCatalogPackagePayload = {};
        const numericFields: (keyof UpdateCatalogPackagePayload)[] = [
          'duration_minutes',
          'floor_price',
          'verified_min',
          'recommended_verified',
          'verified_max',
          'recommended_confirmed',
          'confirmed_max',
          'recommended_expert',
          'expert_max',
        ];
        for (const field of numericFields) {
          const nextNum = Number(form[field as keyof PackageFormState].toString().trim());
          if (nextNum !== editingPkg[field]) {
            (diff as Record<string, number>)[field] = nextNum;
          }
        }
        if (form.is_active !== editingPkg.is_active) {
          diff.is_active = form.is_active;
        }
        if (Object.keys(diff).length === 0) {
          closeModal();
          return;
        }
        await updateMutation.mutateAsync({ id: editingPkg.id, payload: diff });
      }
    } catch (err: unknown) {
      console.error('Package save failed:', err);
      const code = getApiErrorCode(err);

      if (code === 'package_not_found' || code === 'category_not_found') {
        setModalMode(null);
        setEditingPkg(null);
        onToast(
          'error',
          err instanceof ApiError && err.message
            ? err.message
            : t('catalogue.packages.notFoundRefresh')
        );
        void refetch();
      } else if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setModalError(t('catalogue.packages.permissionDeniedModify'));
      } else if (err instanceof ApiError && err.status < 500 && err.message) {
        // Show the API validation/rule message directly (e.g. invalid_package_prices naming the rule)
        setModalError(err.message);
      } else {
        setModalError(t('catalogue.packages.saveFailed'));
      }
      return;
    } finally {
      submittingRef.current = false;
      setPendingModalSubmit(false);
    }

    const toastKey =
      modalMode === 'create'
        ? 'catalogue.packages.createdToast'
        : 'catalogue.packages.updatedToast';
    setModalMode(null);
    setEditingPkg(null);
    onToast('success', t(toastKey, { size: t(SIZE_LABEL_KEYS[form.size]) }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalMode || submittingRef.current) return;

    const numericCheck = validateNumericInputs(form, t);
    if (numericCheck) {
      setModalError(numericCheck);
      return;
    }

    if (modalMode === 'edit' && editingPkg?.is_active && !form.is_active) {
      setPendingModalSubmit(true);
      return;
    }

    await executeSaveForm();
  };

  if (isLoading) {
    return (
      <div className="py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-center">
        <AwoLoader size="sm" message={t('catalogue.packages.loading')} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-center space-y-3">
        <AlertCircle className="w-9 h-9 text-rose-500 mx-auto" />
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          {t('catalogue.packages.unableToLoad')}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {error instanceof ApiError && (error.status === 401 || error.status === 403)
            ? t('catalogue.packages.permissionDeniedView')
            : t('catalogue.packages.loadFailed')}
        </p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-gradient text-white text-xs font-bold rounded-xl cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{t('common.retry')}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Section Heading + Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {categoryName
              ? t('catalogue.packages.heading', { trade: categoryName })
              : t('catalogue.packages.defaultHeading')}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('catalogue.packages.subtitle')}
          </p>
        </div>
        {missingSizes.length > 0 && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-gradient hover:opacity-95 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('catalogue.packages.addPackage')}</span>
          </button>
        )}
      </div>

      {sortedPackages.length === 0 ? (
        <div className="py-12 bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-2.5">
          <Layers className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
            {t('catalogue.packages.emptyTitle', {
              trade: categoryName || t('catalogue.packages.thisTrade'),
            })}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isActiveFilter !== undefined
              ? t('catalogue.packages.emptyFilterHint')
              : t('catalogue.packages.emptyDefaultHint')}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {sortedPackages.map((pkg) => {
            const sizeLabel = t(SIZE_LABEL_KEYS[pkg.size]);
            return (
            <motion.div
              key={pkg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className={`bg-white dark:bg-slate-900 rounded-2xl border shadow-xs overflow-hidden ${
                pkg.is_active
                  ? 'border-slate-200/80 dark:border-slate-800'
                  : 'border-slate-200/60 dark:border-slate-800/70 opacity-75'
              }`}
            >
              {/* Card Header */}
              <div className="px-5 py-3.5 bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {sizeLabel}
                    </h4>
                    <StatusBadge
                      label={pkg.is_active ? t('common.active') : t('common.inactive')}
                      variant={pkg.is_active ? 'success' : 'neutral'}
                      dot
                      shape="pill"
                      uppercase={false}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {t('catalogue.packages.minutesUnit', { min: pkg.duration_minutes })}
                    </span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <span>
                        {t('catalogue.packages.floorColon', {
                          price: formatPrice(pkg.floor_price, lang),
                        })}
                      </span>
                      <FloorInfoBadge />
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleSwitch(pkg)}
                    disabled={togglingId === pkg.id}
                    role="switch"
                    aria-checked={pkg.is_active}
                    aria-label={t('catalogue.packages.toggleAria', { size: sizeLabel })}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
                      pkg.is_active ? 'bg-[#38B449]' : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        pkg.is_active ? 'translate-x-4.5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenHistory('package', pkg.id)}
                    title={t('catalogue.packages.viewHistoryTitle')}
                    aria-label={t('catalogue.packages.viewHistoryAria')}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors cursor-pointer"
                  >
                    <History className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(pkg)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>{t('common.edit')}</span>
                  </button>
                </div>
              </div>

              {/* Visual Price Band + 3-row Price Table */}
              <div className="px-5 py-3.5">
                <PriceBandBar pkg={pkg} />
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        <th className="py-2 pr-4 w-36">{t('catalogue.packages.levelColumn')}</th>
                        <th className="py-2 px-4 text-right">{t('catalogue.packages.minColumn')}</th>
                        <th className="py-2 px-4 text-right">{t('catalogue.packages.recommendedColumn')}</th>
                        <th className="py-2 pl-4 text-right">{t('catalogue.packages.maxColumn')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 tabular-nums">
                      <tr>
                        <td className="py-2.5 pr-4 font-semibold text-sky-700 dark:text-sky-300">
                          {t('providers.levels.verified')}
                        </td>
                        <td className="py-2.5 px-4 text-right text-slate-600 dark:text-slate-300">
                          {formatPrice(pkg.verified_min, lang)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-bold text-slate-900 dark:text-white">
                          {formatPrice(pkg.recommended_verified, lang)}
                        </td>
                        <td className="py-2.5 pl-4 text-right text-slate-600 dark:text-slate-300">
                          {formatPrice(pkg.verified_max, lang)}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 pr-4 font-semibold text-indigo-700 dark:text-indigo-300">
                          {t('providers.levels.confirmed')}
                        </td>
                        <td className="py-2.5 px-4 text-right text-slate-600 dark:text-slate-300">
                          {formatPrice(pkg.verified_max, lang)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-bold text-slate-900 dark:text-white">
                          {formatPrice(pkg.recommended_confirmed, lang)}
                        </td>
                        <td className="py-2.5 pl-4 text-right text-slate-600 dark:text-slate-300">
                          {formatPrice(pkg.confirmed_max, lang)}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 pr-4 font-semibold text-purple-700 dark:text-purple-300">
                          {t('providers.levels.expert')}
                        </td>
                        <td className="py-2.5 px-4 text-right text-slate-600 dark:text-slate-300">
                          {formatPrice(pkg.confirmed_max, lang)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-bold text-slate-900 dark:text-white">
                          {formatPrice(pkg.recommended_expert, lang)}
                        </td>
                        <td className="py-2.5 pl-4 text-right text-slate-600 dark:text-slate-300">
                          {formatPrice(pkg.expert_max, lang)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
            );
          })}
        </div>
      )}

      {/* Confirmation before deactivating a package from the card switch */}
      <ConfirmModal
        isOpen={Boolean(deactivateTarget)}
        title={
          deactivateTarget
            ? t('catalogue.packages.deactivateTitle', {
                size: t(SIZE_LABEL_KEYS[deactivateTarget.size]),
              })
            : ''
        }
        description={
          deactivateTarget
            ? t('catalogue.packages.deactivateDesc', {
                size: t(SIZE_LABEL_KEYS[deactivateTarget.size]),
                trade: categoryName || t('catalogue.packages.thisTrade'),
              })
            : ''
        }
        confirmText={t('catalogue.packages.deactivateConfirm')}
        cancelText={t('catalogue.packages.keepActive')}
        variant="warning"
        isLoading={Boolean(togglingId)}
        onClose={() => {
          if (!togglingId) setDeactivateTarget(null);
        }}
        onConfirm={() => {
          if (deactivateTarget) {
            void executeToggleActive(deactivateTarget, false);
          }
        }}
      />

      {/* Confirmation if deactivating inside the Edit modal */}
      <ConfirmModal
        isOpen={pendingModalSubmit}
        zIndex="z-70"
        title={t('catalogue.packages.deactivateTitle', {
          size: t(SIZE_LABEL_KEYS[form.size]),
        })}
        description={t('catalogue.packages.deactivateDesc', {
          size: t(SIZE_LABEL_KEYS[form.size]),
          trade: categoryName || t('catalogue.packages.thisTrade'),
        })}
        confirmText={t('catalogue.packages.saveAndDeactivate')}
        cancelText={t('common.back')}
        variant="warning"
        isLoading={isSubmitting}
        onClose={() => {
          if (!isSubmitting) setPendingModalSubmit(false);
        }}
        onConfirm={() => {
          void executeSaveForm();
        }}
      />

      {/* Create / Edit Package Modal */}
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
                    <Layers className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {modalMode === 'create'
                        ? t('catalogue.packages.addPackageTitle', {
                            tradeSuffix: categoryName ? ` (${categoryName})` : '',
                          })
                        : t('catalogue.packages.editPackageTitle', {
                            size: t(SIZE_LABEL_KEYS[form.size]),
                            tradeSuffix: categoryName ? ` · ${categoryName}` : '',
                          })}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {t('catalogue.packages.modalSubtitle', {
                        minPrice: formatPrice(minPackagePrice, lang),
                      })}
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

              <form noValidate onSubmit={handleSubmit} className="p-6 space-y-5">
                {modalError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 flex items-start gap-2 text-rose-700 dark:text-rose-300 text-xs font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                    <span>{modalError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="pkg-size"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {t('catalogue.packages.sizeField')}
                    </label>
                    {modalMode === 'create' ? (
                      <select
                        id="pkg-size"
                        value={form.size}
                        disabled={isSubmitting}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, size: e.target.value as PackageSize }))
                        }
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449]"
                      >
                        {missingSizes.map((s) => (
                          <option key={s} value={s}>
                            {t(SIZE_LABEL_KEYS[s])}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="px-3 py-2 text-sm font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300">
                        {t(SIZE_LABEL_KEYS[form.size])}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="pkg-duration"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {t('catalogue.packages.durationField')} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="pkg-duration"
                      type="number"
                      min={15}
                      max={600}
                      step={1}
                      disabled={isSubmitting}
                      value={form.duration_minutes}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, duration_minutes: e.target.value }));
                        if (modalError) setModalError(null);
                      }}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <label
                        htmlFor="pkg-floor"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        {t('catalogue.packages.floorField')} <span className="text-rose-500">*</span>
                      </label>
                      <FloorInfoBadge />
                    </div>
                    <input
                      id="pkg-floor"
                      type="number"
                      min={minPackagePrice}
                      step={100}
                      disabled={isSubmitting}
                      value={form.floor_price}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, floor_price: e.target.value }));
                        if (modalError) setModalError(null);
                      }}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449]"
                    />
                  </div>
                </div>

                {/* 3-level Price Grid */}
                <div className="space-y-3">
                  <div className="grid grid-cols-4 gap-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-1">
                    <span>{t('catalogue.packages.levelColumn')}</span>
                    <span>{t('catalogue.packages.minFHeader')}</span>
                    <span>{t('catalogue.packages.recommendedFHeader')}</span>
                    <span>{t('catalogue.packages.maxFHeader')}</span>
                  </div>

                  {/* Verified */}
                  <div className="grid grid-cols-4 gap-3 items-center p-3 rounded-xl bg-sky-50/40 dark:bg-sky-950/20 border border-sky-200/70 dark:border-sky-800/40">
                    <span className="text-xs font-bold text-sky-700 dark:text-sky-300">
                      {t('providers.levels.verified')}
                    </span>
                    <input
                      aria-label={t('catalogue.packages.validation.verifiedMinPriceAria')}
                      type="number"
                      step={100}
                      disabled={isSubmitting}
                      value={form.verified_min}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, verified_min: e.target.value }));
                        if (modalError) setModalError(null);
                      }}
                      className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                    />
                    <input
                      aria-label={t('catalogue.packages.validation.verifiedRecPriceAria')}
                      type="number"
                      step={100}
                      disabled={isSubmitting}
                      value={form.recommended_verified}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, recommended_verified: e.target.value }));
                        if (modalError) setModalError(null);
                      }}
                      className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                    />
                    <input
                      aria-label={t('catalogue.packages.validation.verifiedMaxPriceAria')}
                      type="number"
                      step={100}
                      disabled={isSubmitting}
                      value={form.verified_max}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, verified_max: e.target.value }));
                        if (modalError) setModalError(null);
                      }}
                      className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>

                  {/* Confirmed */}
                  <div className="grid grid-cols-4 gap-3 items-center p-3 rounded-xl bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-800/40">
                    <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                      {t('providers.levels.confirmed')}
                    </span>
                    <div
                      className="px-2.5 py-1.5 text-sm rounded-lg border border-slate-200/70 dark:border-slate-700/60 bg-slate-100/80 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 tabular-nums"
                      title={t('catalogue.packages.matchesVerifiedMax')}
                    >
                      {form.verified_max || '—'}
                    </div>
                    <input
                      aria-label={t('catalogue.packages.validation.confirmedRecPriceAria')}
                      type="number"
                      step={100}
                      disabled={isSubmitting}
                      value={form.recommended_confirmed}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, recommended_confirmed: e.target.value }));
                        if (modalError) setModalError(null);
                      }}
                      className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                    />
                    <input
                      aria-label={t('catalogue.packages.validation.confirmedMaxPriceAria')}
                      type="number"
                      step={100}
                      disabled={isSubmitting}
                      value={form.confirmed_max}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, confirmed_max: e.target.value }));
                        if (modalError) setModalError(null);
                      }}
                      className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>

                  {/* Expert */}
                  <div className="grid grid-cols-4 gap-3 items-center p-3 rounded-xl bg-purple-50/40 dark:bg-purple-950/20 border border-purple-200/70 dark:border-purple-800/40">
                    <span className="text-xs font-bold text-purple-700 dark:text-purple-300">
                      {t('providers.levels.expert')}
                    </span>
                    <div
                      className="px-2.5 py-1.5 text-sm rounded-lg border border-slate-200/70 dark:border-slate-700/60 bg-slate-100/80 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 tabular-nums"
                      title={t('catalogue.packages.matchesConfirmedMax')}
                    >
                      {form.confirmed_max || '—'}
                    </div>
                    <input
                      aria-label={t('catalogue.packages.validation.expertRecPriceAria')}
                      type="number"
                      step={100}
                      disabled={isSubmitting}
                      value={form.recommended_expert}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, recommended_expert: e.target.value }));
                        if (modalError) setModalError(null);
                      }}
                      className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                    />
                    <input
                      aria-label={t('catalogue.packages.validation.expertMaxPriceAria')}
                      type="number"
                      step={100}
                      disabled={isSubmitting}
                      value={form.expert_max}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, expert_max: e.target.value }));
                        if (modalError) setModalError(null);
                      }}
                      className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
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
                  <span>{t('catalogue.packages.activeCheckbox')}</span>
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
                        ? t('catalogue.packages.createButton')
                        : t('catalogue.packages.saveButton')}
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
