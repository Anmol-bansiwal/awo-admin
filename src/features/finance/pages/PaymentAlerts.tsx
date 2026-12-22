import React from 'react';
import { DetailsDrawer } from '../../../components/DetailsDrawer';
import { formatDateTime } from '../../../utils/formatters';
import { useTranslation } from '../../../i18n';
import { BookingLink, DetailNote, DetailRows } from '../components/FinanceDetails';
import { FinanceListPage } from '../components/FinanceListPage';
import { FinanceStatus } from '../components/FinanceStatus';
import type { PaymentAlert } from '../finance.types';
import { humanize } from '../utils/financeFormatters';
import { bookingColumn, dateColumn, textColumn } from '../utils/columns';

const statusOf = (alert: PaymentAlert) => (alert.resolved_at ? 'resolved' : 'open');

export const PaymentAlerts: React.FC = () => {
  const { t } = useTranslation();
  const adviceFor = (kind: string) =>
    kind === 'hold_ending'
      ? t('finance.paymentAlerts.advice.hold_ending')
      : kind === 'transfer_stuck'
        ? t('finance.paymentAlerts.advice.transfer_stuck')
        : null;

  return (
    <FinanceListPage<PaymentAlert>
      title={t('finance.paymentAlerts.title')}
      description={t('finance.paymentAlerts.description')}
      resource="payment-alerts"
      itemName={t('finance.paymentAlerts.itemName')}
      rowKey={(a) => a.id}
      statuses={['open', 'resolved']}
      defaultStatus="open"
      columns={[
        bookingColumn<PaymentAlert>(t('finance.columns.booking')),
        textColumn<PaymentAlert>(t('finance.columns.problem'), (a) => humanize(a.kind)),
        textColumn<PaymentAlert>(t('finance.columns.detail'), (a) => a.detail),
        textColumn<PaymentAlert>(t('finance.columns.status'), (a) => <FinanceStatus status={statusOf(a)} />),
        dateColumn<PaymentAlert>(t('finance.columns.found'), (a) => a.created_at),
      ]}
      drawerTitle={t('finance.paymentAlerts.drawerTitle')}
      renderDetails={(a) => (
        <>
          <DetailsDrawer.Hero
            label={t('finance.columns.problem')}
            value={humanize(a.kind)}
            badge={<FinanceStatus status={statusOf(a)} size="md" />}
          />
          <DetailNote title={t('finance.columns.detail')} text={a.detail} variant="warning" />
          <DetailNote title={t('finance.paymentAlerts.whatToDo')} text={adviceFor(a.kind)} />
          <DetailRows
            title={t('finance.paymentAlerts.alertTitle')}
            rows={[
              [t('finance.columns.booking'), <BookingLink id={a.booking_id} />],
              [t('finance.columns.found'), formatDateTime(a.created_at)],
              [t('finance.paymentAlerts.lastSeen'), formatDateTime(a.last_seen_at)],
              [t('finance.paymentAlerts.resolved'), a.resolved_at && formatDateTime(a.resolved_at)],
            ]}
          />
        </>
      )}
    />
  );
};
