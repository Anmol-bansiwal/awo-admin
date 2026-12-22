import React from 'react';
import { DetailsDrawer } from '../../../components/DetailsDrawer';
import { formatDateTime } from '../../../utils/formatters';
import { useTranslation } from '../../../i18n';
import { DetailNote, DetailRows } from '../components/FinanceDetails';
import { FinanceListPage } from '../components/FinanceListPage';
import { FinanceStatus } from '../components/FinanceStatus';
import { financeApi } from '../finance.api';
import type { PayoutAccount } from '../finance.types';
import { humanize } from '../utils/financeFormatters';
import { requireText } from '../utils/validation';
import { dateColumn, personColumn, statusColumn, textColumn } from '../utils/columns';

export const PayoutAccounts: React.FC = () => {
  const { t } = useTranslation();
  return (
    <FinanceListPage<PayoutAccount>
      title={t('finance.payoutAccounts.title')}
      description={t('finance.payoutAccounts.description')}
      resource="payout-accounts"
      itemName={t('finance.payoutAccounts.itemName')}
      rowKey={(a) => a.id}
      statuses={['pending', 'approved', 'rejected', 'replaced']}
      defaultStatus="pending"
      columns={[
        personColumn<PayoutAccount>(t('finance.columns.provider'), (a) => a.provider),
        textColumn<PayoutAccount>(t('finance.columns.accountHolder'), (a) => a.holder_name),
        textColumn<PayoutAccount>(t('finance.columns.operator'), (a) => humanize(a.operator)),
        textColumn<PayoutAccount>(t('finance.columns.number'), (a) => a.phone),
        statusColumn<PayoutAccount>(t('finance.columns.status')),
        dateColumn<PayoutAccount>(t('finance.columns.sent'), (a) => a.created_at),
      ]}
      drawerTitle={t('finance.payoutAccounts.drawerTitle')}
      renderDetails={(a) => (
        <>
          <DetailsDrawer.Hero
            label={humanize(a.operator)}
            value={a.phone}
            badge={<FinanceStatus status={a.status} size="md" />}
          />
          {a.status === 'pending' && (
            <DetailNote
              title={t('finance.payoutAccounts.compareTitle')}
              text={t('finance.payoutAccounts.compareText')}
              variant="warning"
            />
          )}
          <DetailRows
            title={t('finance.payoutAccounts.ownerTitle')}
            rows={[
              [t('finance.columns.provider'), a.provider.full_name],
              [t('finance.columns.accountHolder'), a.holder_name],
              [t('finance.payoutAccounts.providerPhone'), a.provider.phone],
              [t('finance.columns.sent'), formatDateTime(a.created_at)],
              [t('finance.payoutAccounts.decidedBy'), a.decided_by && a.decided_by.full_name],
              [t('finance.payoutAccounts.decided'), a.decided_at && formatDateTime(a.decided_at)],
            ]}
          />
          <DetailNote title={t('finance.payoutAccounts.rejectionReason')} text={a.rejection_reason} variant="danger" />
        </>
      )}
      actions={(a) =>
        a.status === 'pending'
          ? [
              {
                label: t('finance.payoutAccounts.reject'),
                variant: 'danger',
                description: t('finance.payoutAccounts.rejectDesc'),
                fields: [{ name: 'reason', label: t('common.reason'), type: 'textarea', maxLength: 500 }],
                validate: ({ reason }) => requireText(reason, t('finance.common.minChars')),
                run: ({ reason }) => financeApi.rejectPayoutAccount(a.id, reason.trim()),
                success: t('finance.payoutAccounts.rejectSuccess'),
              },
              {
                label: t('finance.payoutAccounts.approve'),
                variant: 'success',
                description: t('finance.payoutAccounts.approveDesc', {
                  name: a.provider.full_name,
                  phone: a.phone,
                  holder: a.holder_name,
                }),
                run: () => financeApi.approvePayoutAccount(a.id),
                success: t('finance.payoutAccounts.approveSuccess'),
              },
            ]
          : []
      }
    />
  );
};
