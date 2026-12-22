import React from 'react';
import { DetailsDrawer } from '../../../components/DetailsDrawer';
import { formatCurrency, formatDateTime } from '../../../utils/formatters';
import { useTranslation } from '../../../i18n';
import { BookingLink, DetailRows } from '../components/FinanceDetails';
import { FinanceListPage } from '../components/FinanceListPage';
import { FinanceStatus } from '../components/FinanceStatus';
import type { Payment } from '../finance.types';
import { usePaymentDetailsQuery } from '../hooks/useFinance';
import { humanize } from '../utils/financeFormatters';
import {
  amountColumn,
  bookingColumn,
  dateColumn,
  personColumn,
  statusColumn,
  textColumn,
} from '../utils/columns';

const STATUSES = [
  'created',
  'pending',
  'held',
  'released',
  'refund_pending',
  'refunded',
  'expired',
  'cancelled',
];

/** Attempts and refunds are only in the details of a payment. */
const PaymentHistory: React.FC<{ id: string }> = ({ id }) => {
  const { t } = useTranslation();
  const { data, isLoading, error } = usePaymentDetailsQuery(id);
  if (isLoading) return <p className="text-xs text-slate-500">{t('finance.common.historyLoading')}</p>;
  if (error || !data) {
    return (
      <DetailsDrawer.Callout variant="danger">
        {error?.message ?? t('finance.common.historyUnavailable')}
      </DetailsDrawer.Callout>
    );
  }
  return (
    <>
      {data.attempts.length > 0 && (
        <DetailsDrawer.Section title={t('finance.transactions.attemptsTitle')}>
          {data.attempts.map((attempt) => (
            <DetailsDrawer.Row
              key={attempt.id}
              label={`${humanize(attempt.operator)} · ${formatDateTime(attempt.created_at)}`}
              value={<FinanceStatus status={attempt.status} />}
              subvalue={attempt.failure_reason && humanize(attempt.failure_reason)}
            />
          ))}
        </DetailsDrawer.Section>
      )}
      {data.refunds.length > 0 && (
        <DetailsDrawer.Section title={t('finance.transactions.refundsTitle')}>
          {data.refunds.map((refund) => (
            <DetailsDrawer.Row
              key={refund.id}
              label={`${humanize(refund.reason)} · ${formatCurrency(refund.amount)}`}
              value={<FinanceStatus status={refund.status} />}
            />
          ))}
        </DetailsDrawer.Section>
      )}
    </>
  );
};

interface PaymentListPageProps {
  title: string;
  description: string;
  statuses: string[];
  defaultStatus?: string;
  children?: React.ReactNode;
}

/** Also used by the escrow page, which shows the same payments. */
export const PaymentListPage: React.FC<PaymentListPageProps> = (props) => {
  const { t } = useTranslation();
  const columns = [
    bookingColumn<Payment>(t('finance.columns.booking')),
    personColumn<Payment>(t('finance.columns.customer'), (p) => p.customer),
    personColumn<Payment>(t('finance.columns.provider'), (p) => p.provider),
    amountColumn<Payment>(t('finance.columns.amount'), (p) => p.amount),
    textColumn<Payment>(t('finance.columns.operator'), (p) => humanize(p.operator)),
    statusColumn<Payment>(t('finance.columns.status')),
    dateColumn<Payment>(t('finance.columns.created'), (p) => p.created_at),
  ];

  return (
    <FinanceListPage<Payment>
      {...props}
      resource="payments"
      itemName={t('finance.transactions.itemName')}
      rowKey={(p) => p.id}
      columns={columns}
      searchPlaceholder={t('finance.transactions.searchPlaceholder')}
      drawerTitle={t('finance.transactions.drawerTitle')}
      renderDetails={(p) => (
        <>
          <DetailsDrawer.Hero
            label={t('finance.transactions.customerPrice')}
            value={formatCurrency(p.amount)}
            badge={<FinanceStatus status={p.status} size="md" />}
          />
          <DetailRows
            title={t('finance.transactions.splitTitle')}
            rows={[
              [
                t('finance.transactions.commissionRow', {
                  percent: p.commission_percent,
                  level: humanize(p.provider_level),
                }),
                formatCurrency(p.commission_amount),
              ],
              [t('finance.transactions.ofWhichKene'), formatCurrency(p.kene_amount)],
              [t('finance.transactions.providerShare'), formatCurrency(p.provider_amount)],
              [
                p.top_up_amount > 0
                  ? t('finance.transactions.addedByAwo')
                  : t('finance.transactions.keptByAwo'),
                p.top_up_amount === 0 ? null : formatCurrency(Math.abs(p.top_up_amount)),
              ],
              [
                t('finance.transactions.jekoFee'),
                p.collection_fee === null ? null : formatCurrency(p.collection_fee),
              ],
            ]}
          />
          <DetailRows
            title={t('finance.transactions.paymentTitle')}
            rows={[
              [t('finance.columns.booking'), <BookingLink id={p.booking_id} />],
              [t('finance.columns.customer'), `${p.customer.full_name} · ${p.customer.phone}`],
              [t('finance.columns.provider'), `${p.provider.full_name} · ${p.provider.phone}`],
              [t('finance.transactions.payBefore'), formatDateTime(p.payable_until)],
              [t('finance.transactions.received'), p.held_at && formatDateTime(p.held_at)],
              [
                t('finance.transactions.heldUntil'),
                p.status === 'held' && p.hold_until ? formatDateTime(p.hold_until) : null,
              ],
              [t('finance.transactions.released'), p.released_at && formatDateTime(p.released_at)],
            ]}
          />
          <PaymentHistory id={p.id} />
        </>
      )}
    />
  );
};

export const Transactions: React.FC = () => {
  const { t } = useTranslation();
  return (
    <PaymentListPage
      title={t('finance.transactions.title')}
      description={t('finance.transactions.description')}
      statuses={STATUSES}
    />
  );
};
