import React, { useState } from 'react';
import { Save } from 'lucide-react';
import { AwoLoader } from '../../../components/AwoLoader';
import { ToastAlert, type ToastMessage } from '../../../components/ToastAlert';
import { formatDateTime } from '../../../utils/formatters';
import { useTranslation } from '../../../i18n';
import { FinanceHeader } from '../components/FinanceHeader';
import { financeApi } from '../finance.api';
import { useCommissionSettingsQuery, useFinanceMutation } from '../hooks/useFinance';

/** Commission configuration page (`/commission`) allowing admins to view and update fee rates. */
export const Commission: React.FC = () => {
  const { t } = useTranslation();
  const { data: settings, isLoading, error } = useCommissionSettingsQuery();
  const mutation = useFinanceMutation();
  /** Only what was typed. The rest shows the saved value. */
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const changes = (settings ?? [])
    .filter(({ key, value }) => edits[key] !== undefined && Number(edits[key]) !== value)
    .map(({ key }) => ({ key, value: Number(edits[key]) }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate(() => financeApi.updateSettings(changes), {
      onSuccess: () => {
        setEdits({});
        setToast({ type: 'success', text: t('finance.commission.savedSuccess') });
      },
      onError: (err) => setToast({ type: 'error', text: err.message }),
    });
  };

  return (
    <div className="space-y-6 max-w-4xl w-full min-w-0">
      <FinanceHeader
        title={t('finance.commission.title')}
        description={t('finance.commission.description')}
      />
      <ToastAlert toast={toast} onClose={() => setToast(null)} />
      {isLoading && <AwoLoader size="md" message={t('finance.commission.loading')} />}
      {error && <ToastAlert toast={{ type: 'error', text: error.message }} />}

      {settings && (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="px-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs divide-y divide-slate-100 dark:divide-slate-800">
            {settings.map((setting) => (
              <label
                key={setting.key}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <span className="min-w-0 space-y-0.5">
                  <span className="font-bold text-xs text-slate-900 dark:text-white block">
                    {setting.label}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                    {setting.description}
                  </span>
                  {setting.updated_by && (
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      {t('finance.commission.changedBy', {
                        name: setting.updated_by.full_name,
                        date: formatDateTime(setting.updated_at),
                      })}
                    </span>
                  )}
                </span>
                <input
                  type="number"
                  required
                  min={setting.min}
                  max={setting.max}
                  step={1 / 10 ** setting.decimals}
                  value={edits[setting.key] ?? setting.value}
                  onChange={(e) => setEdits((prev) => ({ ...prev, [setting.key]: e.target.value }))}
                  className="w-40 shrink-0 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#38B449]/20 focus:border-[#38B449]"
                />
              </label>
            ))}
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={changes.length === 0 || mutation.isPending}
              className="px-6 py-2.5 bg-brand-gradient hover:opacity-95 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" />
              <span>{mutation.isPending ? t('common.saving') : t('common.saveChanges')}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
