import React from 'react';
import { DetailsDrawer } from '../../../components/DetailsDrawer';
import { formatCurrency, formatDateTime } from '../../../utils/formatters';
import { useTranslation } from '../../../i18n';
import { BookingLink, DetailNote, DetailRows } from '../components/FinanceDetails';
import { FinanceListPage } from '../components/FinanceListPage';
import { FinanceStatus } from '../components/FinanceStatus';
import { financeApi } from '../finance.api';
import type { Payout } from '../finance.types';
import { humanize } from '../utils/financeFormatters';
import {
  amountColumn,
  bookingColumn,
  dateColumn,
  personColumn,
  statusColumn,
  textColumn,
} from '../utils/columns';

export const Payouts: React.FC = () => {
  const { t } = useTranslation();
  return (
    <FinanceListPage<Payout>
      title={t('finance.payouts.title')}
      description={t('finance.payouts.description')}
      resource="payouts"
      itemName={t('finance.payouts.itemName')}
      rowKey={(p) => p.id}
      statuses={['scheduled', 'blocked', 'processing', 'paid', 'failed', 'cancelled']}
      columns={[
        bookingColumn<Payout>(t('finance.columns.booking')),
        personColumn<Payout>(t('finance.columns.provider'), (p) => p.provider),
        amountColumn<Payout>(t('finance.columns.netAmount'), (p) => p.net_amount),
        textColumn<Payout>(t('finance.columns.problem'), (p) => humanize(p.problem ?? p.blocked_reason)),
        statusColumn<Payout>(t('finance.columns.status')),
        dateColumn<Payout>(t('finance.columns.due'), (p) => p.due_at),
      ]}
      drawerTitle={t('finance.payouts.drawerTitle')}
      renderDetails={(p) => (
        <>
          <DetailsDrawer.Hero
            label={t('finance.payouts.netPayout')}
            value={formatCurrency(p.net_amount)}
            badge={<FinanceStatus status={p.status} size="md" />}
          />
          {p.status === 'blocked' && (
            <DetailNote
              title={t('finance.payouts.blockedTitle')}
              text={t('finance.payouts.blockedText')}
              variant="warning"
            />
          )}
          <DetailNote title={t('finance.payouts.problemTitle')} text={p.problem && humanize(p.problem)} variant="danger" />
          <DetailRows
            title={t('finance.payouts.amountTitle')}
            rows={[
              [t('finance.payouts.providerShare'), formatCurrency(p.amount)],
              [t('finance.payouts.withheld'), formatCurrency(p.deductions_amount)],
              [
                t('finance.payouts.transferFee'),
                p.transfer_fee === null ? null : formatCurrency(p.transfer_fee),
              ],
            ]}
          />
          <DetailRows
            title={t('finance.payouts.payoutTitle')}
            rows={[
              [t('finance.columns.booking'), <BookingLink id={p.booking_id} />],
              [t('finance.columns.provider'), `${p.provider.full_name} · ${p.provider.phone}`],
              [t('finance.payouts.account'), p.account && `${humanize(p.account.operator)} · ${p.account.phone}`],
              [t('finance.columns.due'), p.due_at && formatDateTime(p.due_at)],
              [t('finance.payouts.paid'), p.paid_at && formatDateTime(p.paid_at)],
              [t('finance.payouts.decidedBy'), p.decided_by && p.decided_by.full_name],
            ]}
          />
        </>
      )}
      actions={(p) =>
        p.status === 'failed'
          ? [
              {
                label: t('finance.payouts.sendAgain'),
                variant: 'success',
                description: t('finance.payouts.sendAgainDesc', {
                  amount: formatCurrency(p.net_amount),
                  name: p.provider.full_name,
                }),
                run: () => financeApi.retryPayout(p.id),
                success: t('finance.payouts.sendAgainSuccess'),
              },
            ]
          : []
      }
    />
  );
};
