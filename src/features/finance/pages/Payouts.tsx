import React from 'react';
import { DetailsDrawer } from '../../../components/DetailsDrawer';
import { formatCurrency, formatDateTime } from '../../../utils/formatters';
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

export const Payouts: React.FC = () => (
  <FinanceListPage<Payout>
    title="Provider Payouts"
    description="What providers earn on each paid job. Due payouts are sent automatically."
    resource="payouts"
    itemName="payouts"
    rowKey={(p) => p.id}
    statuses={['scheduled', 'blocked', 'processing', 'paid', 'failed', 'cancelled']}
    columns={[
      bookingColumn<Payout>(),
      personColumn<Payout>('Provider', (p) => p.provider),
      amountColumn<Payout>('Net amount', (p) => p.net_amount),
      textColumn<Payout>('Problem', (p) => humanize(p.problem ?? p.blocked_reason)),
      statusColumn<Payout>(),
      dateColumn<Payout>('Due', (p) => p.due_at),
    ]}
    drawerTitle="Payout details"
    renderDetails={(p) => (
      <>
        <DetailsDrawer.Hero
          label="Net payout"
          value={formatCurrency(p.net_amount)}
          badge={<FinanceStatus status={p.status} size="md" />}
        />
        {p.status === 'blocked' && (
          <DetailNote
            title="Blocked"
            text="A problem was reported on this job. The payout restarts once the complaint is settled."
            variant="warning"
          />
        )}
        <DetailNote title="Problem" text={p.problem && humanize(p.problem)} variant="danger" />
        <DetailRows
          title="Amount"
          rows={[
            ['Provider share', formatCurrency(p.amount)],
            ['Withheld (penalties, fees)', formatCurrency(p.deductions_amount)],
            [
              'Transfer fee paid by AWO',
              p.transfer_fee === null ? null : formatCurrency(p.transfer_fee),
            ],
          ]}
        />
        <DetailRows
          title="Payout"
          rows={[
            ['Booking', <BookingLink id={p.booking_id} />],
            ['Provider', `${p.provider.full_name} · ${p.provider.phone}`],
            ['Account', p.account && `${humanize(p.account.operator)} · ${p.account.phone}`],
            ['Due', p.due_at && formatDateTime(p.due_at)],
            ['Paid', p.paid_at && formatDateTime(p.paid_at)],
            ['Decided by', p.decided_by && p.decided_by.full_name],
          ]}
        />
      </>
    )}
    actions={(p) =>
      p.status === 'failed'
        ? [
            {
              label: 'Send again',
              variant: 'success',
              description: `${formatCurrency(p.net_amount)} will be sent to the approved account of ${p.provider.full_name}, within 30 seconds.`,
              run: () => financeApi.retryPayout(p.id),
              success: 'The payout will be sent again.',
            },
          ]
        : []
    }
  />
);
