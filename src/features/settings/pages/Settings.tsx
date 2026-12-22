import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Banknote,
  CalendarClock,
  ChevronDown,
  Clock,
  History,
  Loader2,
  Lock,
  RotateCcw,
  Save,
  ShieldAlert,
  Sliders,
  Tag,
  ToggleRight,
  TrendingDown,
  TrendingUp,
  User as UserIcon,
} from 'lucide-react';
import type { AdminSetting, SettingHistoryEntry, SettingsUpdateItem } from '../settings.types';
import {
  useAdminSettingsQuery,
  useSettingsHistoryQuery,
  useUpdateAdminSettingsMutation,
} from '../hooks/useSettings';
import { useLanguageStore } from '../../../store/useLanguageStore';
import { DataTable, type ColumnDef } from '../../../components/DataTable';
import { ToastAlert, type ToastMessage } from '../../../components/ToastAlert';
import { AwoLoader } from '../../../components/AwoLoader';
import { ApiError, getApiErrorCode } from '../../../api/apiUtils';
import { formatDateTime } from '../../../utils/formatters';
import { useTranslation, type TranslationKey } from '../../../i18n';

type SettingsTab = 'rules' | 'history';

const PAGE_SIZE = 20;

function countDecimals(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed.includes('.')) return 0;
  return trimmed.split('.')[1]?.length ?? 0;
}

function validateSettingInput(
  setting: AdminSetting,
  rawValue: string,
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string
): string | null {
  const trimmed = rawValue.trim();
  if (trimmed === '') {
    return t('settings.validation.required');
  }
  const num = Number(trimmed);
  if (Number.isNaN(num) || !Number.isFinite(num)) {
    return t('settings.validation.invalidNumber');
  }
  if (setting.type === 'switch') {
    return num === 0 || num === 1 ? null : t('settings.validation.invalidSwitch');
  }
  if (setting.decimals === 0 && !Number.isInteger(num)) {
    return t('settings.validation.wholeNumberOnly');
  }
  if (countDecimals(trimmed) > setting.decimals) {
    if (setting.decimals === 0) return t('settings.validation.wholeNumberOnly');
    return setting.decimals === 1
      ? t('settings.validation.tooManyDecimalsSingle')
      : t('settings.validation.tooManyDecimalsPlural', { decimals: setting.decimals });
  }
  if (num < setting.min || num > setting.max) {
    return t('settings.validation.outOfRange', { min: setting.min, max: setting.max });
  }
  return null;
}

function getCombinationValidationError(
  settings: AdminSetting[],
  effectiveNumericMap: Map<string, number>,
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string
): string | null {
  const confirmedJobs = effectiveNumericMap.get('level.confirmed.min_jobs');
  const expertJobs = effectiveNumericMap.get('level.expert.min_jobs');
  const confirmedRating = effectiveNumericMap.get('level.confirmed.min_rating');
  const expertRating = effectiveNumericMap.get('level.expert.min_rating');

  const hasJobs =
    settings.some((s) => s.key === 'level.confirmed.min_jobs') &&
    settings.some((s) => s.key === 'level.expert.min_jobs');
  if (
    hasJobs &&
    confirmedJobs !== undefined &&
    expertJobs !== undefined &&
    expertJobs <= confirmedJobs
  ) {
    return t('settings.validation.expertJobsHigher');
  }

  const hasRating =
    settings.some((s) => s.key === 'level.confirmed.min_rating') &&
    settings.some((s) => s.key === 'level.expert.min_rating');
  if (
    hasRating &&
    confirmedRating !== undefined &&
    expertRating !== undefined &&
    expertRating < confirmedRating
  ) {
    return t('settings.validation.expertRatingHigher');
  }

  return null;
}

function extractInvalidKey(err: unknown): string | null {
  if (!err || typeof err !== 'object' || !('details' in err)) return null;
  const details = (err as { details?: unknown }).details;
  if (details && typeof details === 'object' && 'key' in details) {
    const keyVal = (details as { key?: unknown }).key;
    return typeof keyVal === 'string' ? keyVal : null;
  }
  return null;
}

interface GroupMetaKeys {
  titleKey: TranslationKey;
  descriptionKey: TranslationKey;
  icon: React.ReactNode;
  iconBg: string;
}

const KNOWN_GROUP_ORDER = [
  'feature',
  'level_promotion',
  'level_demotion',
  'job_validation',
  'payout',
  'pricing',
  'schedule',
] as const;

const GROUP_META_MAP: Record<string, GroupMetaKeys> = {
  feature: {
    titleKey: 'settings.groups.feature.title',
    descriptionKey: 'settings.groups.feature.description',
    icon: <ToggleRight className="w-4 h-4" />,
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/40 text-[#38B449] dark:text-emerald-400',
  },
  level_promotion: {
    titleKey: 'settings.groups.level_promotion.title',
    descriptionKey: 'settings.groups.level_promotion.description',
    icon: <TrendingUp className="w-4 h-4" />,
    iconBg: 'bg-[#EAF7EC] dark:bg-emerald-950/40 text-[#38B449] dark:text-emerald-400',
  },
  level_demotion: {
    titleKey: 'settings.groups.level_demotion.title',
    descriptionKey: 'settings.groups.level_demotion.description',
    icon: <TrendingDown className="w-4 h-4" />,
    iconBg: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400',
  },
  job_validation: {
    titleKey: 'settings.groups.job_validation.title',
    descriptionKey: 'settings.groups.job_validation.description',
    icon: <Clock className="w-4 h-4" />,
    iconBg: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400',
  },
  payout: {
    titleKey: 'settings.groups.payout.title',
    descriptionKey: 'settings.groups.payout.description',
    icon: <Banknote className="w-4 h-4" />,
    iconBg: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400',
  },
  pricing: {
    titleKey: 'settings.groups.pricing.title',
    descriptionKey: 'settings.groups.pricing.description',
    icon: <Tag className="w-4 h-4" />,
    iconBg: 'bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400',
  },
  schedule: {
    titleKey: 'settings.groups.schedule.title',
    descriptionKey: 'settings.groups.schedule.description',
    icon: <CalendarClock className="w-4 h-4" />,
    iconBg: 'bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400',
  },
};

function formatGroupTitle(groupKey: string): string {
  return groupKey
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/**
 * Dynamic admin Settings page (`GET/PUT /api/v1/admin/settings` and `GET /api/v1/admin/settings/history`).
 * Groups settings dynamically by their `group` field so new backend rule sections appear automatically.
 */
export const Settings: React.FC = () => {
  const { lang, setLang } = useLanguageStore();
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<SettingsTab>('rules');
  const [editedValues, setEditedValues] = useState<Record<string, string>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<ToastMessage | null>(null);

  // History filter & pagination
  const [historyPage, setHistoryPage] = useState(1);
  const [historyKeyFilter, setHistoryKeyFilter] = useState('');

  const {
    data: settings = [],
    isLoading: isSettingsLoading,
    isError: isSettingsError,
    error: settingsError,
    refetch: refetchSettings,
  } = useAdminSettingsQuery(lang);

  const updateMutation = useUpdateAdminSettingsMutation();

  const historyQuery = useSettingsHistoryQuery(
    historyPage,
    PAGE_SIZE,
    historyKeyFilter || undefined,
    lang
  );

  const showToast = (type: ToastMessage['type'], text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  const groupedSettings = useMemo(() => {
    const groupsMap = new Map<string, AdminSetting[]>();
    for (const setting of settings) {
      const groupKey = setting.group || 'general';
      const existing = groupsMap.get(groupKey);
      if (existing) {
        existing.push(setting);
      } else {
        groupsMap.set(groupKey, [setting]);
      }
    }

    const orderedKeys: string[] = [];
    for (const known of KNOWN_GROUP_ORDER) {
      if (groupsMap.has(known)) orderedKeys.push(known);
    }
    for (const key of groupsMap.keys()) {
      if (!orderedKeys.includes(key)) orderedKeys.push(key);
    }

    return orderedKeys.map((key) => {
      const mapped = GROUP_META_MAP[key];
      return {
        groupKey: key,
        meta: mapped
          ? {
              title: t(mapped.titleKey),
              description: t(mapped.descriptionKey),
              icon: mapped.icon,
              iconBg: mapped.iconBg,
            }
          : {
              title: formatGroupTitle(key),
              description: t('settings.groups.other.description'),
              icon: <Sliders className="w-4 h-4" />,
              iconBg: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
            },
        items: groupsMap.get(key) ?? [],
      };
    });
  }, [settings, t]);

  const getRawValue = (s: AdminSetting): string =>
    s.key in editedValues ? editedValues[s.key] : String(s.value);

  const changedPayload = useMemo<SettingsUpdateItem[]>(() => {
    return settings
      .map((s) => {
        if (!(s.key in editedValues)) return null;
        const raw = editedValues[s.key].trim();
        if (raw === '') return null;
        const parsed = Number(raw);
        if (Number.isNaN(parsed) || parsed === s.value) return null;
        return { key: s.key, value: parsed };
      })
      .filter((item): item is SettingsUpdateItem => item !== null);
  }, [settings, editedValues]);

  const hasUnsavedChanges = changedPayload.length > 0;

  const handleValueChange = (setting: AdminSetting, value: string) => {
    setEditedValues((prev) => ({ ...prev, [setting.key]: value }));
    setFormError(null);
    const err = validateSettingInput(setting, value, t);
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (err) {
        next[setting.key] = err;
      } else {
        delete next[setting.key];
      }
      return next;
    });
  };

  const handleResetFieldToDefault = (setting: AdminSetting) => {
    handleValueChange(setting, String(setting.default_value));
  };

  const handleDiscardChanges = () => {
    setEditedValues({});
    setFieldErrors({});
    setFormError(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasUnsavedChanges || updateMutation.isPending) return;

    const nextFieldErrors: Record<string, string> = {};
    const numericMap = new Map<string, number>();

    for (const setting of settings) {
      const raw = getRawValue(setting);
      const err = validateSettingInput(setting, raw, t);
      if (err) {
        nextFieldErrors[setting.key] = err;
      } else {
        numericMap.set(setting.key, Number(raw.trim()));
      }
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setFormError(t('settings.fixHighlightedFields'));
      return;
    }

    const comboErr = getCombinationValidationError(settings, numericMap, t);
    if (comboErr) {
      setFormError(comboErr);
      return;
    }

    setFieldErrors({});
    setFormError(null);

    try {
      await updateMutation.mutateAsync({ settings: changedPayload });
      setEditedValues({});
      showToast('success', t('settings.saveSuccess'));
    } catch (err: unknown) {
      console.error('Failed to update settings:', err);
      const code = getApiErrorCode(err);

      if (code === 'invalid_setting_combination') {
        setFormError(
          err instanceof ApiError && err.message
            ? err.message
            : t('settings.validation.expertJobsHigher')
        );
        return;
      }

      if (code === 'invalid_setting_value') {
        const badKey = extractInvalidKey(err);
        if (badKey) {
          setFieldErrors((prev) => ({
            ...prev,
            [badKey]:
              err instanceof ApiError && err.message ? err.message : t('settings.invalidValueSummary'),
          }));
        }
        setFormError(t('settings.invalidValueSummary'));
        return;
      }

      if (code === 'unknown_setting') {
        setFormError(t('settings.unknownSetting'));
        return;
      }

      if (code === 'payment_not_configured') {
        setFormError(
          err instanceof ApiError && err.message
            ? err.message
            : t('settings.paymentNotConfigured')
        );
        return;
      }

      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setFormError(t('settings.permissionDeniedUpdate'));
        return;
      }

      setFormError(t('settings.saveFailed'));
    }
  };

  const switchSettingKeys = useMemo(
    () => new Set(settings.filter((s) => s.type === 'switch').map((s) => s.key)),
    [settings]
  );

  const renderSettingRow = (s: AdminSetting) => {
    const rawVal = getRawValue(s);
    const err = fieldErrors[s.key];
    const parsedNum = Number(rawVal.trim());
    const isSwitch = s.type === 'switch';
    const isOn = parsedNum === 1;
    const isModified = s.key in editedValues && parsedNum !== s.value;
    const isAtDefault = parsedNum === s.default_value;
    const isLocked = Boolean(s.is_locked);
    const showMinPriceTestNotice =
      s.key === 'pricing.min_package_price' &&
      rawVal.trim() !== '' &&
      !Number.isNaN(parsedNum) &&
      parsedNum < 5000;
    const step = s.decimals === 0 ? 1 : Number((1 / Math.pow(10, s.decimals)).toFixed(s.decimals));

    return (
      <div
        key={s.key}
        className={`p-4 sm:p-5 rounded-xl border transition-colors ${
          err
            ? 'border-rose-300 dark:border-rose-800/70 bg-rose-50/40 dark:bg-rose-950/20'
            : isLocked
              ? 'border-slate-200/70 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/25 opacity-75'
              : isModified
                ? 'border-[#38B449]/60 bg-emerald-50/30 dark:bg-emerald-950/15'
                : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-1 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor={`setting-${s.key}`}
                className="text-sm font-bold text-slate-900 dark:text-white"
              >
                {s.label}
              </label>
              {isModified && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-[#38B449] dark:text-emerald-300">
                  {t('settings.badges.modified')}
                </span>
              )}
              {isLocked && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  <Lock className="w-3 h-3" />
                  {t('settings.badges.locked')}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {s.description}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[11px] text-slate-400 dark:text-slate-500">
              {isSwitch ? (
                <span>
                  {t('settings.meta.defaultVal', {
                    value: s.default_value === 1 ? t('settings.switch.on') : t('settings.switch.off'),
                  })}
                </span>
              ) : (
                <>
                  <span>
                    {t('settings.meta.range', { min: s.min, max: s.max })} (
                    {s.decimals === 0
                      ? t('settings.meta.wholeNumber')
                      : t('settings.meta.maxDecimals', { decimals: s.decimals })}
                    )
                  </span>
                  <span>•</span>
                  <span>{t('settings.meta.defaultVal', { value: s.default_value })}</span>
                </>
              )}
              {s.updated_at && (
                <>
                  <span>•</span>
                  <span>
                    {t('settings.meta.updated', { date: formatDateTime(s.updated_at) })}
                    {s.updated_by?.full_name
                      ? ` ${t('settings.meta.updatedBy', { name: s.updated_by.full_name })}`
                      : ''}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full md:w-auto">
            {isSwitch ? (
              <div className="flex items-center gap-2.5 ml-auto md:ml-0">
                <span
                  className={`text-xs font-bold ${
                    isLocked
                      ? 'text-slate-400 dark:text-slate-500'
                      : isOn
                        ? 'text-[#38B449] dark:text-emerald-400'
                        : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {isOn ? t('settings.switch.on') : t('settings.switch.off')}
                </span>
                <button
                  id={`setting-${s.key}`}
                  type="button"
                  role="switch"
                  aria-checked={isOn}
                  aria-label={s.label}
                  disabled={isLocked || updateMutation.isPending}
                  onClick={() => handleValueChange(s, isOn ? '0' : '1')}
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#38B449]/30 disabled:opacity-50 disabled:cursor-not-allowed ${
                    isLocked ? 'cursor-not-allowed' : 'cursor-pointer'
                  } ${
                    isOn
                      ? isLocked
                        ? 'bg-slate-400 dark:bg-slate-600'
                        : 'bg-[#38B449]'
                      : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      isOn ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            ) : (
              <input
                id={`setting-${s.key}`}
                type="number"
                min={s.min}
                max={s.max}
                step={step}
                inputMode={s.decimals === 0 ? 'numeric' : 'decimal'}
                disabled={isLocked || updateMutation.isPending}
                value={rawVal}
                onChange={(e) => handleValueChange(s, e.target.value)}
                className={`w-full md:w-32 px-3 py-2 text-sm font-bold text-right tabular-nums rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 transition-all disabled:opacity-60 ${
                  err
                    ? 'border-rose-400 dark:border-rose-600 focus:ring-rose-500/20 focus:border-rose-500'
                    : 'border-slate-200 dark:border-slate-700 focus:ring-[#38B449]/25 focus:border-[#38B449]'
                }`}
              />
            )}

            <button
              type="button"
              disabled={isLocked || isAtDefault || updateMutation.isPending}
              onClick={() => handleResetFieldToDefault(s)}
              title={t('settings.meta.resetToDefault', {
                value: isSwitch
                  ? s.default_value === 1
                    ? t('settings.switch.on')
                    : t('settings.switch.off')
                  : s.default_value,
              })}
              className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
            >
              {t('settings.meta.defaultButton')}
            </button>
          </div>
        </div>

        {showMinPriceTestNotice && (
          <p className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>{t('settings.minPackagePriceTestNotice')}</span>
          </p>
        )}

        {err && (
          <p className="text-xs font-medium text-rose-600 dark:text-rose-400 mt-2 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{err}</span>
          </p>
        )}
      </div>
    );
  };

  const historyColumns: ColumnDef<SettingHistoryEntry>[] = [
    {
      key: 'created_at',
      header: t('settings.history.columns.date'),
      className: 'text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap',
      render: (row) => formatDateTime(row.created_at),
    },
    {
      key: 'label',
      header: t('settings.history.columns.setting'),
      render: (row) => (
        <div className="min-w-0">
          <span className="font-semibold text-slate-900 dark:text-white text-xs block">
            {row.label}
          </span>
          <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
            {row.key}
          </span>
        </div>
      ),
    },
    {
      key: 'change',
      header: t('settings.history.columns.change'),
      render: (row) => {
        const formatVal = (val: number) =>
          switchSettingKeys.has(row.key)
            ? val === 1
              ? t('settings.switch.on')
              : t('settings.switch.off')
            : val;

        return (
          <div className="inline-flex items-center gap-2 tabular-nums text-xs">
            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
              {formatVal(row.old_value)}
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-[#38B449] dark:text-emerald-300 border border-[#38B449]/20 font-bold">
              {formatVal(row.new_value)}
            </span>
          </div>
        );
      },
    },
    {
      key: 'admin',
      header: t('settings.history.columns.admin'),
      render: (row) => (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
          <UserIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>{row.admin?.full_name || t('common.system')}</span>
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <ToastAlert toast={toastMessage} onClose={() => setToastMessage(null)} />

      {/* Header + Segmented Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Sliders className="w-5 h-5 text-[#38B449] shrink-0" />
            <span>{t('settings.title')}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('settings.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <div
            role="group"
            aria-label={t('settings.langAria')}
            className="inline-flex items-center gap-1 p-1 bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 rounded-xl"
          >
            {(['fr', 'en'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                aria-pressed={lang === code}
                className={`px-2.5 py-1.5 rounded-lg text-xs uppercase transition-all cursor-pointer ${
                  lang === code
                    ? 'bg-white dark:bg-slate-900 text-[#38B449] dark:text-emerald-400 font-bold shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium'
                }`}
              >
                {code}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('rules')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs transition-all cursor-pointer ${
                activeTab === 'rules'
                  ? 'bg-white dark:bg-slate-900 text-[#38B449] dark:text-emerald-400 font-bold shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>{t('settings.tabs.rules')}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs transition-all cursor-pointer ${
                activeTab === 'history'
                  ? 'bg-white dark:bg-slate-900 text-[#38B449] dark:text-emerald-400 font-bold shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>{t('settings.tabs.history')}</span>
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'rules' ? (
        isSettingsLoading ? (
          <div className="py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-center">
            <AwoLoader size="sm" message={t('settings.loadingRules')} />
          </div>
        ) : isSettingsError ? (
          <div className="p-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-center space-y-3">
            <AlertCircle className="w-9 h-9 text-rose-500 mx-auto" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {t('settings.unableToLoadTitle')}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {settingsError instanceof ApiError &&
              (settingsError.status === 401 || settingsError.status === 403)
                ? t('settings.permissionDeniedView')
                : t('settings.loadFailed')}
            </p>
            <button
              type="button"
              onClick={() => void refetchSettings()}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-gradient text-white text-xs font-bold rounded-xl cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('common.retry')}</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-6">
            {formError && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 flex items-start gap-2.5 text-rose-700 dark:text-rose-300 text-xs font-semibold"
              >
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                <span>{formError}</span>
              </motion.div>
            )}

            {groupedSettings.map(({ groupKey, meta, items }) => (
              <div
                key={groupKey}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4"
              >
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${meta.iconBg}`}
                  >
                    {meta.icon}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {meta.title}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {meta.description}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">{items.map(renderSettingRow)}</div>
              </div>
            ))}

            {/* Sticky Footer Save Bar */}
            <div
              className={`sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5 rounded-2xl border transition-all duration-200 ${
                hasUnsavedChanges
                  ? 'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-[#38B449]/40 shadow-xl ring-1 ring-[#38B449]/15'
                  : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 shadow-xs'
              }`}
            >
              <span
                className={`text-xs font-semibold ${
                  hasUnsavedChanges
                    ? 'text-[#38B449] dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400 font-medium'
                }`}
              >
                {hasUnsavedChanges
                  ? changedPayload.length === 1
                    ? t('settings.unsavedSingle', { count: changedPayload.length })
                    : t('settings.unsavedPlural', { count: changedPayload.length })
                  : t('settings.allUpToDate')}
              </span>

              <div className="flex items-center gap-2.5 ml-auto">
                <button
                  type="button"
                  disabled={!hasUnsavedChanges || updateMutation.isPending}
                  onClick={handleDiscardChanges}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/70 rounded-xl transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {t('common.discard')}
                </button>

                <button
                  type="submit"
                  disabled={!hasUnsavedChanges || updateMutation.isPending}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-brand-gradient hover:opacity-95 text-white text-xs font-bold shadow-md transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {updateMutation.isPending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>{t('common.saveChanges')}</span>
                </button>
              </div>
            </div>
          </form>
        )
      ) : (
        <DataTable<SettingHistoryEntry>
          data={historyQuery.data?.data || []}
          columns={historyColumns}
          keyExtractor={(row) => row.id}
          headerControl={
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-full sm:w-72">
                <select
                  aria-label={t('settings.history.filterAria')}
                  value={historyKeyFilter}
                  onChange={(e) => {
                    setHistoryKeyFilter(e.target.value);
                    setHistoryPage(1);
                  }}
                  className="w-full appearance-none bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-xl py-2.5 pl-3.5 pr-8 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449] cursor-pointer"
                >
                  <option value="">{t('settings.history.filterAll')}</option>
                  {settings.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t('settings.history.newestFirst')}
              </span>
            </div>
          }
          isLoading={historyQuery.isLoading}
          loadingMessage={t('settings.history.loading')}
          isError={historyQuery.isError}
          errorMessage={
            historyQuery.error instanceof ApiError &&
            (historyQuery.error.status === 401 || historyQuery.error.status === 403)
              ? t('settings.history.permissionDenied')
              : t('settings.history.loadFailed')
          }
          onRetry={() => void historyQuery.refetch()}
          emptyTitle={t('settings.history.emptyTitle')}
          emptyMessage={t('settings.history.emptyMessage')}
          emptyIcon={<History className="w-7 h-7 text-slate-400 dark:text-slate-500" />}
          pagination={{
            currentPage: historyQuery.data?.metadata?.page ?? historyPage,
            pageSize: historyQuery.data?.metadata?.page_size ?? PAGE_SIZE,
            totalItems: historyQuery.data?.metadata?.total ?? 0,
            onPageChange: setHistoryPage,
            itemName: t('settings.history.itemName'),
          }}
        />
      )}
    </div>
  );
};
