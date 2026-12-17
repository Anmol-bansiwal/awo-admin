import React from 'react';
import { DetailsDrawer } from '../../../components/DetailsDrawer';
import { formatCurrency, formatDateTime } from '../../../utils/formatters';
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

const COLUMNS = [
  bookingColumn<Payment>(),
  personColumn<Payment>('Customer', (p) => p.customer),
  personColumn<Payment>('Provider', (p) => p.provider),
  amountColumn<Payment>('Amount', (p) => p.amount),
  textColumn<Payment>('Operator', (p) => humanize(p.operator)),
  statusColumn<Payment>(),
  dateColumn<Payment>('Created', (p) => p.created_at),
];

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
  const { data, isLoading, error } = usePaymentDetailsQuery(id);
  if (isLoading) return <p className="text-xs text-slate-500">Loading history...</p>;
  if (error || !data) {
    return (
      <DetailsDrawer.Callout variant="danger">
        {error?.message ?? 'History is unavailable.'}
      </DetailsDrawer.Callout>
    );
  }
  return (
    <>
      {data.attempts.length > 0 && (
        <DetailsDrawer.Section title="Payment attempts">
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
        <DetailsDrawer.Section title="Refunds">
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
export const PaymentListPage: React.FC<PaymentListPageProps> = (props) => (
  <FinanceListPage<Payment>
    {...props}
    resource="payments"
    itemName="payments"
    rowKey={(p) => p.id}
    columns={COLUMNS}
    searchPlaceholder="Search by customer or provider name, or phone"
    drawerTitle="Payment details"
    renderDetails={(p) => (
      <>
        <DetailsDrawer.Hero
          label="Customer price"
          value={formatCurrency(p.amount)}
          badge={<FinanceStatus status={p.status} size="md" />}
        />
        <DetailRows
          title="Split"
          rows={[
            [
              `AWO commission (${p.commission_percent}%, ${humanize(p.provider_level)})`,
              formatCurrency(p.commission_amount),
            ],
            ['of which Kènè', formatCurrency(p.kene_amount)],
            ['Provider share', formatCurrency(p.provider_amount)],
            [
              p.top_up_amount > 0 ? 'Added by AWO (replacement)' : 'Kept by AWO (replacement)',
              p.top_up_amount === 0 ? null : formatCurrency(Math.abs(p.top_up_amount)),
            ],
            ['Jèko fee', p.collection_fee === null ? null : formatCurrency(p.collection_fee)],
          ]}
        />
        <DetailRows
          title="Payment"
          rows={[
            ['Booking', <BookingLink id={p.booking_id} />],
            ['Customer', `${p.customer.full_name} · ${p.customer.phone}`],
            ['Provider', `${p.provider.full_name} · ${p.provider.phone}`],
            ['Pay before', formatDateTime(p.payable_until)],
            ['Received', p.held_at && formatDateTime(p.held_at)],
            [
              'Held by Jèko until',
              p.status === 'held' && p.hold_until ? formatDateTime(p.hold_until) : null,
            ],
            ['Released', p.released_at && formatDateTime(p.released_at)],
          ]}
        />
        <PaymentHistory id={p.id} />
      </>
    )}
  />
);

export const Transactions: React.FC = () => (
  <PaymentListPage
    title="Transactions"
    description="Every customer payment, from the request to the release or the refund."
    statuses={STATUSES}
  />
);
