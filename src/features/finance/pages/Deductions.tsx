import React from 'react';
import { DetailsDrawer } from '../../../components/DetailsDrawer';
import { formatCurrency, formatDateTime } from '../../../utils/formatters';
import { useTranslation } from '../../../i18n';
import type { FinanceAction } from '../components/FinanceActionModal';
import { BookingLink, DetailNote, DetailRows } from '../components/FinanceDetails';
import { FinanceListPage } from '../components/FinanceListPage';
import { FinanceStatus } from '../components/FinanceStatus';
import { financeApi } from '../finance.api';
import type { Deduction } from '../finance.types';
import { humanize } from '../utils/financeFormatters';
import { requireText } from '../utils/validation';
import {
  amountColumn,
  bookingColumn,
  dateColumn,
  personColumn,
  statusColumn,
  textColumn,
} from '../utils/columns';

export const Deductions: React.FC = () => {
  const { t } = useTranslation();

  const deductionActions = (deduction: Deduction): FinanceAction[] => {
    const { provider } = deduction;
    const actions: FinanceAction[] = [];
    if (provider.jobs_paused) {
      actions.push({
        label: t('finance.deductions.allowNewJobs'),
        variant: 'warning',
        description: t('finance.deductions.allowNewJobsDesc', { name: provider.full_name }),
        run: () => financeApi.resumeJobs(provider.id),
        success: t('finance.deductions.allowNewJobsSuccess', { name: provider.full_name }),
      });
    }
    if (deduction.status === 'open') {
      actions.push({
        label: t('finance.deductions.waive'),
        variant: 'danger',
        description: t('finance.deductions.waiveDesc', {
          amount: formatCurrency(deduction.amount - deduction.withheld_amount),
        }),
        fields: [{ name: 'reason', label: t('common.reason'), type: 'textarea', maxLength: 300 }],
        validate: ({ reason }) => requireText(reason, t('finance.common.minChars')),
        run: ({ reason }) => financeApi.waiveDeduction(deduction.id, reason.trim()),
        success: t('finance.deductions.waiveSuccess'),
      });
    }
    return actions;
  };

  return (
    <FinanceListPage<Deduction>
      title={t('finance.deductions.title')}
      description={t('finance.deductions.description')}
      resource="deductions"
      itemName={t('finance.deductions.itemName')}
      rowKey={(d) => d.id}
      statuses={['open', 'settled', 'waived']}
      columns={[
        bookingColumn<Deduction>(t('finance.columns.booking')),
        personColumn<Deduction>(t('finance.columns.provider'), (d) => d.provider),
        textColumn<Deduction>(t('finance.columns.reason'), (d) => humanize(d.reason)),
        amountColumn<Deduction>(t('finance.columns.amount'), (d) => d.amount),
        amountColumn<Deduction>(t('finance.columns.withheld'), (d) => d.withheld_amount),
        statusColumn<Deduction>(t('finance.columns.status')),
        dateColumn<Deduction>(t('finance.columns.created'), (d) => d.created_at),
      ]}
      drawerTitle={t('finance.deductions.drawerTitle')}
      renderDetails={(d) => (
        <>
          <DetailsDrawer.Hero
            label={humanize(d.reason)}
            value={formatCurrency(d.amount)}
            badge={<FinanceStatus status={d.status} size="md" />}
          />
          <DetailRows
            title={t('finance.deductions.deductionTitle')}
            rows={[
              [t('finance.columns.booking'), <BookingLink id={d.booking_id} />],
              [t('finance.columns.provider'), `${d.provider.full_name} · ${d.provider.phone}`],
              [
                t('finance.deductions.newJobs'),
                d.provider.jobs_paused
                  ? t('finance.deductions.jobsPaused')
                  : t('finance.deductions.jobsAllowed'),
              ],
              [t('finance.deductions.alreadyWithheld'), formatCurrency(d.withheld_amount)],
              [t('finance.columns.created'), formatDateTime(d.created_at)],
            ]}
          />
          <DetailNote title={t('finance.deductions.waivedNote')} text={d.note} />
        </>
      )}
      actions={deductionActions}
    />
  );
};
