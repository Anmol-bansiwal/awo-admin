import React from 'react';
import { DetailsDrawer } from '../../../components/DetailsDrawer';
import { formatDateTime } from '../../../utils/formatters';
import { BookingLink, DetailNote, DetailRows } from '../components/FinanceDetails';
import { FinanceListPage } from '../components/FinanceListPage';
import { FinanceStatus } from '../components/FinanceStatus';
import type { PaymentAlert } from '../finance.types';
import { humanize } from '../utils/financeFormatters';
import { bookingColumn, dateColumn, textColumn } from '../utils/columns';

const statusOf = (alert: PaymentAlert) => (alert.resolved_at ? 'resolved' : 'open');

const ADVICE: Record<string, string> = {
  hold_ending: 'Jèko stops holding this money in less than 3 days. Decide before.',
  transfer_stuck:
    'No result after 24 hours. Check it in the Jèko dashboard: it is never sent twice.',
};

export const PaymentAlerts: React.FC = () => (
  <FinanceListPage<PaymentAlert>
    title="Payment Alerts"
    description="Differences between AWO and Jèko, found every night. An alert closes by itself once the problem is gone."
    resource="payment-alerts"
    itemName="alerts"
    rowKey={(a) => a.id}
    statuses={['open', 'resolved']}
    defaultStatus="open"
    columns={[
      bookingColumn<PaymentAlert>(),
      textColumn<PaymentAlert>('Problem', (a) => humanize(a.kind)),
      textColumn<PaymentAlert>('Detail', (a) => a.detail),
      textColumn<PaymentAlert>('Status', (a) => <FinanceStatus status={statusOf(a)} />),
      dateColumn<PaymentAlert>('Found', (a) => a.created_at),
    ]}
    drawerTitle="Payment alert"
    renderDetails={(a) => (
      <>
        <DetailsDrawer.Hero
          label="Problem"
          value={humanize(a.kind)}
          badge={<FinanceStatus status={statusOf(a)} size="md" />}
        />
        <DetailNote title="Detail" text={a.detail} variant="warning" />
        <DetailNote title="What to do" text={ADVICE[a.kind] ?? null} />
        <DetailRows
          title="Alert"
          rows={[
            ['Booking', <BookingLink id={a.booking_id} />],
            ['Found', formatDateTime(a.created_at)],
            ['Last seen', formatDateTime(a.last_seen_at)],
            ['Resolved', a.resolved_at && formatDateTime(a.resolved_at)],
          ]}
        />
      </>
    )}
  />
);
