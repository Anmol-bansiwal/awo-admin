import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  CalendarClock,
  ChevronDown,
  Clock,
  History,
  Loader2,
  RotateCcw,
  Save,
  ShieldAlert,
  Sliders,
  Tag,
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
import { DataTable, type ColumnDef } from '../../../components/DataTable';
import { ToastAlert, type ToastMessage } from '../../../components/ToastAlert';
import { AwoLoader } from '../../../components/AwoLoader';
import { ApiError, getApiErrorCode } from '../../../api/apiUtils';
import { formatDateTime } from '../../../utils/formatters';

type SettingsTab = 'rules' | 'history';

const PAGE_SIZE = 20;

function countDecimals(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed.includes('.')) return 0;
  return trimmed.split('.')[1]?.length ?? 0;
}

function validateSettingInput(setting: AdminSetting, rawValue: string): string | null {
  const trimmed = rawValue.trim();
  if (trimmed === '') {
    return 'Value is required.';
  }
  const num = Number(trimmed);
  if (Number.isNaN(num) || !Number.isFinite(num)) {
    return 'Enter a valid number.';
  }
  if (setting.decimals === 0 && !Number.isInteger(num)) {
    return 'Must be a whole number.';
  }
  if (countDecimals(trimmed) > setting.decimals) {
    return setting.decimals === 0
      ? 'Must be a whole number.'
      : `At most ${setting.decimals} decimal ${setting.decimals === 1 ? 'place' : 'places'} allowed.`;
  }
  if (num < setting.min || num > setting.max) {
    return `Must be between ${setting.min} and ${setting.max}.`;
  }
  return null;
}

function getCombinationValidationError(
  settings: AdminSetting[],
  effectiveNumericMap: Map<string, number>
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
    return 'Jobs to reach Expert must be greater than jobs to reach Confirmed.';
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
    return 'Rating to reach Expert cannot be lower than rating to reach Confirmed.';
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

interface GroupMeta {
  title: string;
  description: string;
  icon: React.ReactNode;
  iconBg: string;
}

const KNOWN_GROUP_ORDER = [
  'level_promotion',
  'level_demotion',
  'job_validation',
  'payout',
  'pricing',
  'schedule',
] as const;

const GROUP_META_MAP: Record<string, GroupMeta> = {
  level_promotion: {
    title: 'Promotion',
    description: 'Thresholds and eligibility rules for Confirmed and Expert proposals.',
    icon: <TrendingUp className="w-4 h-4" />,
    iconBg: 'bg-[#EAF7EC] dark:bg-emerald-950/40 text-[#38B449] dark:text-emerald-400',
  },
  level_demotion: {
    title: 'Move down',
    description: 'Poor-workmanship case limit before a demotion proposal or alert is created.',
    icon: <TrendingDown className="w-4 h-4" />,
    iconBg: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400',
  },
  job_validation: {
    title: 'Job validation',
    description: 'Time window after completion code for clients to confirm or report an issue.',
    icon: <Clock className="w-4 h-4" />,
    iconBg: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400',
  },
  payout: {
    title: 'Payout',
    description: 'Clean-job thresholds for fast payouts on confirmation (Confirmed & Expert Talents).',
    icon: <Banknote className="w-4 h-4" />,
    iconBg: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400',
  },
  pricing: {
    title: 'Prices',
    description: 'Cooldown period between Talent price updates within allowed package ranges.',
    icon: <Tag className="w-4 h-4" />,
    iconBg: 'bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400',
  },
  schedule: {
    title: 'Schedule',
    description: 'Buffer margin added to travel time between consecutive Talent jobs.',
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
  } = useAdminSettingsQuery();

  const updateMutation = useUpdateAdminSettingsMutation();

  const historyQuery = useSettingsHistoryQuery(
    historyPage,
    PAGE_SIZE,
    historyKeyFilter || undefined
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

    return orderedKeys.map((key) => ({
      groupKey: key,
      meta: GROUP_META_MAP[key] ?? {
        title: formatGroupTitle(key),
        description: 'Configurable platform rules for this group.',
        icon: <Sliders className="w-4 h-4" />,
        iconBg: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
      },
      items: groupsMap.get(key) ?? [],
    }));
  }, [settings]);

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
    const err = validateSettingInput(setting, value);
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
      const err = validateSettingInput(setting, raw);
      if (err) {
        nextFieldErrors[setting.key] = err;
      } else {
        numericMap.set(setting.key, Number(raw.trim()));
      }
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setFormError('Fix the highlighted fields before saving.');
      return;
    }

    const comboErr = getCombinationValidationError(settings, numericMap);
    if (comboErr) {
      setFormError(comboErr);
      return;
    }

    setFieldErrors({});
    setFormError(null);

    try {
      await updateMutation.mutateAsync({ settings: changedPayload });
      setEditedValues({});
      showToast('success', 'Settings updated and applied immediately.');
    } catch (err: unknown) {
      console.error('Failed to update settings:', err);
      const code = getApiErrorCode(err);

      if (code === 'invalid_setting_combination') {
        setFormError(
          'Expert thresholds must exceed Confirmed thresholds (more jobs and rating not lower).'
        );
        return;
      }

      if (code === 'invalid_setting_value') {
        const badKey = extractInvalidKey(err);
        if (badKey) {
          setFieldErrors((prev) => ({
            ...prev,
            [badKey]: 'Value is outside the allowed limits or precision.',
          }));
        }
        setFormError('One or more setting values are outside the allowed range or decimals.');
        return;
      }

      if (code === 'unknown_setting') {
        setFormError('An unknown setting key was sent. Refreshing settings is recommended.');
        return;
      }

      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setFormError('You do not have permission to update settings.');
        return;
      }

      setFormError('Unable to save settings right now. Please try again.');
    }
  };

  const renderSettingRow = (s: AdminSetting) => {
    const rawVal = getRawValue(s);
    const err = fieldErrors[s.key];
    const isModified = s.key in editedValues && Number(rawVal.trim()) !== s.value;
    const isAtDefault = Number(rawVal.trim()) === s.default_value;
    const step = s.decimals === 0 ? 1 : Number((1 / Math.pow(10, s.decimals)).toFixed(s.decimals));

    return (
      <div
        key={s.key}
        className={`p-4 sm:p-5 rounded-xl border transition-colors ${
          err
            ? 'border-rose-300 dark:border-rose-800/70 bg-rose-50/40 dark:bg-rose-950/20'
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
                  Modified
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {s.description}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[11px] text-slate-400 dark:text-slate-500">
              <span>
                Range: {s.min} – {s.max} ({s.decimals === 0 ? 'whole number' : `max ${s.decimals} decimals`})
              </span>
              <span>•</span>
              <span>Default: {s.default_value}</span>
              {s.updated_at && (
                <>
                  <span>•</span>
                  <span>
                    Updated {formatDateTime(s.updated_at)}
                    {s.updated_by?.full_name ? ` by ${s.updated_by.full_name}` : ''}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full md:w-auto">
            <input
              id={`setting-${s.key}`}
              type="number"
              min={s.min}
              max={s.max}
              step={step}
              inputMode={s.decimals === 0 ? 'numeric' : 'decimal'}
              disabled={updateMutation.isPending}
              value={rawVal}
              onChange={(e) => handleValueChange(s, e.target.value)}
              className={`w-full md:w-32 px-3 py-2 text-sm font-bold text-right tabular-nums rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 transition-all ${
                err
                  ? 'border-rose-400 dark:border-rose-600 focus:ring-rose-500/20 focus:border-rose-500'
                  : 'border-slate-200 dark:border-slate-700 focus:ring-[#38B449]/25 focus:border-[#38B449]'
              }`}
            />

            <button
              type="button"
              disabled={isAtDefault || updateMutation.isPending}
              onClick={() => handleResetFieldToDefault(s)}
              title={`Reset to default (${s.default_value})`}
              className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
            >
              Default
            </button>
          </div>
        </div>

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
      header: 'Changed At',
      className: 'text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap',
      render: (row) => formatDateTime(row.created_at),
    },
    {
      key: 'label',
      header: 'Setting',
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
      header: 'Change',
      render: (row) => (
        <div className="inline-flex items-center gap-2 tabular-nums text-xs">
          <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
            {row.old_value}
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-[#38B449] dark:text-emerald-300 border border-[#38B449]/20 font-bold">
            {row.new_value}
          </span>
        </div>
      ),
    },
    {
      key: 'admin',
      header: 'Admin',
      render: (row) => (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
          <UserIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>{row.admin?.full_name || 'System'}</span>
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
            <span>Platform &amp; Level Rules</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Configure Talent level thresholds, complaint windows, payout limits, price change delays, and travel margins. Changes apply immediately.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 rounded-xl self-start sm:self-auto">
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
            <span>Rules</span>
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
            <span>History</span>
          </button>
        </div>
      </div>

      {activeTab === 'rules' ? (
        isSettingsLoading ? (
          <div className="py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-center">
            <AwoLoader size="sm" message="Loading level rules..." />
          </div>
        ) : isSettingsError ? (
          <div className="p-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-center space-y-3">
            <AlertCircle className="w-9 h-9 text-rose-500 mx-auto" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Unable to Load Settings
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {settingsError instanceof ApiError &&
              (settingsError.status === 401 || settingsError.status === 403)
                ? 'You do not have permission to view admin settings.'
                : 'Could not retrieve settings right now. Please try again.'}
            </p>
            <button
              type="button"
              onClick={() => void refetchSettings()}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-gradient text-white text-xs font-bold rounded-xl cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry</span>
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
                  ? `${changedPayload.length} unsaved ${changedPayload.length === 1 ? 'change' : 'changes'}`
                  : 'All settings are up to date'}
              </span>

              <div className="flex items-center gap-2.5 ml-auto">
                <button
                  type="button"
                  disabled={!hasUnsavedChanges || updateMutation.isPending}
                  onClick={handleDiscardChanges}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/70 rounded-xl transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Discard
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
                  <span>Save Changes</span>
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
                  aria-label="Filter history by setting"
                  value={historyKeyFilter}
                  onChange={(e) => {
                    setHistoryKeyFilter(e.target.value);
                    setHistoryPage(1);
                  }}
                  className="w-full appearance-none bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-xl py-2.5 pl-3.5 pr-8 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449] cursor-pointer"
                >
                  <option value="">All Settings</option>
                  {settings.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Newest changes first
              </span>
            </div>
          }
          isLoading={historyQuery.isLoading}
          loadingMessage="Loading settings change history..."
          isError={historyQuery.isError}
          errorMessage={
            historyQuery.error instanceof ApiError &&
            (historyQuery.error.status === 401 || historyQuery.error.status === 403)
              ? 'You do not have permission to view settings history.'
              : 'Unable to load settings history right now.'
          }
          onRetry={() => void historyQuery.refetch()}
          emptyTitle="No settings changes recorded yet"
          emptyMessage="Updates to level thresholds will appear here automatically."
          emptyIcon={<History className="w-7 h-7 text-slate-400 dark:text-slate-500" />}
          pagination={{
            currentPage: historyQuery.data?.metadata?.page ?? historyPage,
            pageSize: historyQuery.data?.metadata?.page_size ?? PAGE_SIZE,
            totalItems: historyQuery.data?.metadata?.total ?? 0,
            onPageChange: setHistoryPage,
            itemName: 'changes',
          }}
        />
      )}
    </div>
  );
};
