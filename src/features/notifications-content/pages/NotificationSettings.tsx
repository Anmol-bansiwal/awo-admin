import React, { useState, useEffect } from 'react';
import {
  AlertCircle,
  Info,
  Save,
  RotateCcw,
  AppWindow,
  Sliders,
  Users,
} from 'lucide-react';
import { AwoLoader } from '../../../components/AwoLoader';
import { ToastAlert, type ToastMessage } from '../../../components/ToastAlert';
import { useTranslation, type TranslationKey } from '../../../i18n';
import {
  useNotificationSettingsQuery,
  useUpdateNotificationSettingsMutation,
} from '../hooks/useNotificationSettings';
import type {
  NotificationGroup,
  NotificationAudience,
} from '../notifications-content.types';

// UI currently exposes only the In-App delivery channel; Email/SMS/Push remain preserved in API payloads
const CHANNELS = [
  { key: 'in_app', labelKey: 'notificationsContent.settings.channels.inApp', icon: AppWindow },
] as const;

const GROUP_TRANSLATIONS: Record<string, { category: TranslationKey; description: TranslationKey }> = {
  booking_alerts: {
    category: 'notificationsContent.settings.groups.booking_alerts.category',
    description: 'notificationsContent.settings.groups.booking_alerts.description',
  },
  payment_escrow: {
    category: 'notificationsContent.settings.groups.payment_escrow.category',
    description: 'notificationsContent.settings.groups.payment_escrow.description',
  },
  system_admin: {
    category: 'notificationsContent.settings.groups.system_admin.category',
    description: 'notificationsContent.settings.groups.system_admin.description',
  },
};

const ITEM_TRANSLATIONS: Record<string, { label: TranslationKey; description: TranslationKey }> = {
  booking_created: {
    label: 'notificationsContent.settings.items.booking_created.label',
    description: 'notificationsContent.settings.items.booking_created.description',
  },
  booking_confirmed: {
    label: 'notificationsContent.settings.items.booking_confirmed.label',
    description: 'notificationsContent.settings.items.booking_confirmed.description',
  },
  booking_completed: {
    label: 'notificationsContent.settings.items.booking_completed.label',
    description: 'notificationsContent.settings.items.booking_completed.description',
  },
  payment_deposited: {
    label: 'notificationsContent.settings.items.payment_deposited.label',
    description: 'notificationsContent.settings.items.payment_deposited.description',
  },
  refund_processed: {
    label: 'notificationsContent.settings.items.refund_processed.label',
    description: 'notificationsContent.settings.items.refund_processed.description',
  },
  dispute_escalated_admin: {
    label: 'notificationsContent.settings.items.dispute_escalated_admin.label',
    description: 'notificationsContent.settings.items.dispute_escalated_admin.description',
  },
  system_downtime_alert: {
    label: 'notificationsContent.settings.items.system_downtime_alert.label',
    description: 'notificationsContent.settings.items.system_downtime_alert.description',
  },
};

const AUDIENCE_OPTIONS: { value: NotificationAudience; labelKey: 'notificationsContent.settings.audiences.both' | 'notificationsContent.settings.audiences.customers' | 'notificationsContent.settings.audiences.providers'; activeClasses: string }[] = [
  {
    value: 'both',
    labelKey: 'notificationsContent.settings.audiences.both',
    activeClasses: 'bg-[#38B449] text-white font-bold shadow-xs',
  },
  {
    value: 'customers',
    labelKey: 'notificationsContent.settings.audiences.customers',
    activeClasses: 'bg-indigo-600 text-white font-bold shadow-xs',
  },
  {
    value: 'providers',
    labelKey: 'notificationsContent.settings.audiences.providers',
    activeClasses: 'bg-purple-600 text-white font-bold shadow-xs',
  },
];

/**
 * Notification Preferences page (`/notification-settings`).
 * Filters backend notification groups to the active essential triggers and lets admins
 * adjust target audiences and In-App toggles with dirty-state tracking.
 */
export const NotificationSettings: React.FC = () => {
  const { t } = useTranslation();
  const { data, isLoading, isError, error, refetch } = useNotificationSettingsQuery();
  const updateMutation = useUpdateNotificationSettingsMutation();

  const [groups, setGroups] = useState<NotificationGroup[]>([]);
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    if (data?.groups) {
      // Filter to keep only essential notification groups and events
      const essentialGroupIds = ['booking_alerts', 'payment_escrow', 'system_admin'];
      const essentialItemIds = [
        'booking_created',
        'booking_confirmed',
        'booking_completed',
        'payment_deposited',
        'refund_processed',
        'dispute_escalated_admin',
        'system_downtime_alert',
      ];

      const filteredGroups = data.groups
        .filter((g) => essentialGroupIds.includes(g.id))
        .map((g) => ({
          ...g,
          items: g.items
            .filter((item) => essentialItemIds.includes(item.id))
            .map((item) => ({
              ...item,
              audience: item.audience || 'both',
            })),
        }));

      setGroups(JSON.parse(JSON.stringify(filteredGroups)));
      setIsDirty(false);
    }
  }, [data]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const handleAudienceChange = (
    groupId: string,
    itemId: string,
    audience: NotificationAudience
  ) => {
    setGroups((prevGroups) =>
      prevGroups.map((g) => {
        if (g.id !== groupId) return g;
        return {
          ...g,
          items: g.items.map((item) => {
            if (item.id !== itemId) return item;
            return {
              ...item,
              audience,
            };
          }),
        };
      })
    );
    setIsDirty(true);
  };

  const handleToggle = (
    groupId: string,
    itemId: string,
    channel: 'in_app'
  ) => {
    setGroups((prevGroups) =>
      prevGroups.map((g) => {
        if (g.id !== groupId) return g;
        return {
          ...g,
          items: g.items.map((item) => {
            if (item.id !== itemId) return item;
            return {
              ...item,
              [channel]: !item[channel],
            };
          }),
        };
      })
    );
    setIsDirty(true);
  };

  const handleSave = async () => {
    try {
      // Preserve optional channel fields with boolean defaults in case the backend expects all channel keys
      const payloadGroups = groups.map((g) => ({
        ...g,
        items: g.items.map((item) => ({
          ...item,
          audience: item.audience || 'both',
          email: item.email ?? false,
          sms: item.sms ?? false,
          push: item.push ?? false,
          in_app: item.in_app,
        })),
      }));

      await updateMutation.mutateAsync({ groups: payloadGroups });
      setIsDirty(false);
      showToast('success', t('notificationsContent.settings.toasts.saved'));
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : t('notificationsContent.settings.toasts.saveFailed')
      );
    }
  };

  const handleReset = () => {
    if (data?.groups) {
      const essentialGroupIds = ['booking_alerts', 'payment_escrow', 'system_admin'];
      const essentialItemIds = [
        'booking_created',
        'booking_confirmed',
        'booking_completed',
        'payment_deposited',
        'refund_processed',
        'dispute_escalated_admin',
        'system_downtime_alert',
      ];

      const filteredGroups = data.groups
        .filter((g) => essentialGroupIds.includes(g.id))
        .map((g) => ({
          ...g,
          items: g.items
            .filter((item) => essentialItemIds.includes(item.id))
            .map((item) => ({
              ...item,
              audience: item.audience || 'both',
            })),
        }));

      setGroups(JSON.parse(JSON.stringify(filteredGroups)));
      setIsDirty(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center">
        <AwoLoader size="lg" message={t('notificationsContent.settings.loading')} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-12 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex flex-col items-center justify-center text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center border border-rose-100 dark:border-rose-800/40">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {t('notificationsContent.settings.loadFailedTitle')}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
            {error instanceof Error ? error.message : t('notificationsContent.settings.unexpectedError')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          className="px-4 py-2 bg-brand-gradient hover:opacity-95 text-white rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-xs"
        >
          {t('common.retry')}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      <ToastAlert toast={toast} onClose={() => setToast(null)} />

      {/* Header Banner with Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            {t('notificationsContent.settings.title')}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t('notificationsContent.settings.subtitle')}
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          {isDirty && (
            <button
              type="button"
              onClick={handleReset}
              disabled={updateMutation.isPending}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('common.discard')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSave}
            disabled={!isDirty || updateMutation.isPending}
            className={`inline-flex items-center justify-center space-x-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white shadow-sm transition-all cursor-pointer shrink-0 ${isDirty
                ? 'bg-brand-gradient hover:opacity-95 shadow-emerald-600/20'
                : 'bg-slate-300 dark:bg-slate-700 cursor-not-allowed opacity-70'
              }`}
          >
            <Save className="w-4 h-4" />
            <span>{updateMutation.isPending ? t('common.saving') : t('common.saveChanges')}</span>
          </button>
        </div>
      </div>

      {/* Notification Categories Groups */}
      <div className="space-y-6">
        {groups.map((group) => (
          <div
            key={group.id}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden"
          >
            {/* Group Header */}
            <div className="px-6 py-4 bg-slate-50/60 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-[#38B449] dark:text-emerald-400" />
                  {GROUP_TRANSLATIONS[group.id]
                    ? t(GROUP_TRANSLATIONS[group.id].category)
                    : group.category}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {GROUP_TRANSLATIONS[group.id]
                    ? t(GROUP_TRANSLATIONS[group.id].description)
                    : group.description}
                </p>
              </div>

              {/* Legend for Large Screens */}
              <div className="hidden lg:flex items-center space-x-6 text-[11px] font-semibold text-slate-500 dark:text-slate-400 pr-4">
                <div className="flex items-center space-x-1.5 w-52 justify-center">
                  <Users className="w-3.5 h-3.5" />
                  <span>{t('notificationsContent.settings.targetRecipient')}</span>
                </div>
                {CHANNELS.map(({ key, labelKey, icon: Icon }) => (
                  <div key={key} className="flex items-center space-x-1.5 w-16 justify-center">
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t(labelKey)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Always-sent notice for booking push notifications */}
            {group.id === 'booking_alerts' && (
              <div className="px-6 py-3 bg-blue-50/70 dark:bg-blue-950/25 border-b border-blue-100 dark:border-blue-900/40 flex items-center gap-2 text-[11px] font-medium text-blue-700 dark:text-blue-300">
                <Info className="w-3.5 h-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                <span>{t('notificationsContent.settings.bookingAlwaysSentNote')}</span>
              </div>
            )}

            {/* Group Items List */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {group.items.map((item) => (
                <div
                  key={item.id}
                  className="px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/40 dark:hover:bg-slate-800/20 transition-colors"
                >
                  {/* Event Label & Details */}
                  <div className="space-y-1 max-w-xl">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {ITEM_TRANSLATIONS[item.id] ? t(ITEM_TRANSLATIONS[item.id].label) : item.label}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      {ITEM_TRANSLATIONS[item.id]
                        ? t(ITEM_TRANSLATIONS[item.id].description)
                        : item.description}
                    </p>
                  </div>

                  {/* Target Audience Selector & Channel Switch Toggles */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800 justify-end">
                    {/* Target Recipient Selector */}
                    <div className="flex items-center justify-between sm:justify-start gap-2">
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider lg:hidden">
                        {t('notificationsContent.settings.audiencePrefix')}
                      </span>
                      <div className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200/70 dark:border-slate-700/60 gap-0.5">
                        {AUDIENCE_OPTIONS.map((opt) => {
                          const currentAudience = item.audience || 'both';
                          const isSelected = currentAudience === opt.value;
                          const optLabel = t(opt.labelKey);
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => handleAudienceChange(group.id, item.id, opt.value)}
                              className={`px-2.5 py-1 rounded-lg text-xs transition-all cursor-pointer ${
                                isSelected
                                  ? opt.activeClasses
                                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                              }`}
                              title={t('notificationsContent.settings.deliverTooltip', { label: optLabel })}
                            >
                              {optLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Channel Switch Toggles */}
                    <div className="flex items-center space-x-6 justify-end">
                      {CHANNELS.map(({ key, labelKey, icon: Icon }) => {
                        const isChecked = item[key];
                        const channelLabel = t(labelKey);
                        return (
                          <div
                            key={key}
                            className="flex flex-col lg:flex-row items-center gap-1.5 w-16 justify-center"
                          >
                            <span className="text-[10px] text-slate-400 lg:hidden flex items-center gap-1">
                              <Icon className="w-3 h-3" /> {channelLabel}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleToggle(group.id, item.id, key)}
                              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${isChecked ? 'bg-[#38B449]' : 'bg-slate-200 dark:bg-slate-700'
                                }`}
                              title={t('notificationsContent.settings.toggleTooltip', { label: channelLabel })}
                            >
                              <span
                                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${isChecked ? 'translate-x-4' : 'translate-x-0'
                                  }`}
                              />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
