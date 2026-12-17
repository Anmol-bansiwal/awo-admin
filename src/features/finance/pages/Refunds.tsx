import React from 'react';
import { DetailsDrawer } from '../../../components/DetailsDrawer';
import { formatCurrency, formatDateTime } from '../../../utils/formatters';
import type { FinanceAction } from '../components/FinanceActionModal';
import { BookingLink, DetailNote, DetailRows } from '../components/FinanceDetails';
import { FinanceListPage } from '../components/FinanceListPage';
import { FinanceStatus } from '../components/FinanceStatus';
import { financeApi } from '../finance.api';
import type { Refund } from '../finance.types';
import { humanize } from '../utils/financeFormatters';
import {
  amountColumn,
  bookingColumn,
  dateColumn,
  personColumn,
  statusColumn,
  textColumn,
} from '../utils/columns';

const OPERATORS = ['wave', 'orange', 'mtn', 'moov', 'djamo'];
const IVORIAN_PHONE = /^\+225\d{10}$/;

function refundActions(refund: Refund): FinanceAction[] {
  const amount = formatCurrency(refund.amount);
  if (refund.status === 'awaiting_approval') {
    return [
      {
        label: 'Approve refund',
        variant: 'success',
        description: `${amount} will be sent to ${refund.customer.full_name}. This cannot be undone.`,
        run: () => financeApi.approveRefund(refund.id),
        success: 'Refund approved.',
      },
    ];
  }
  if (refund.status !== 'failed') return [];
  if (refund.method === 'jeko') {
    return [
      {
        label: 'Check again',
        variant: 'success',
        description: 'Jèko returns this money itself. This asks Jèko for the result again.',
        run: () => financeApi.retryRefund(refund.id),
        success: 'Jèko will be asked again.',
      },
    ];
  }
  return [
    {
      label: 'Send again',
      variant: 'success',
      description: `${amount} will be sent to ${refund.customer.full_name}. Leave both fields empty to use the number they paid with. Check any other number with the customer first.`,
      fields: [
        { name: 'operator', label: 'Other operator', type: 'select', options: OPERATORS },
        { name: 'phone', label: 'Other number', type: 'text', placeholder: '+2250700000000' },
      ],
      validate: ({ operator = '', phone = '' }) => {
        if (!operator && !phone.trim()) return null;
        if (!operator) return 'Choose the operator of this number.';
        return IVORIAN_PHONE.test(phone.trim())
          ? null
          : 'Enter an Ivorian number: +225 and 10 digits.';
      },
      run: ({ operator, phone }) =>
        financeApi.retryRefund(refund.id, operator ? { operator, phone: phone.trim() } : undefined),
      success: 'The refund will be sent again.',
    },
  ];
}

export const Refunds: React.FC = () => (
  <FinanceListPage<Refund>
    title="Refunds"
    description="Full refunds are sent automatically. Partial refunds may wait for an approval."
    resource="refunds"
    itemName="refunds"
    rowKey={(r) => r.id}
    statuses={['awaiting_approval', 'scheduled', 'processing', 'completed', 'failed', 'rejected']}
    columns={[
      bookingColumn<Refund>(),
      personColumn<Refund>('Customer', (r) => r.customer),
      amountColumn<Refund>('Amount', (r) => r.amount),
      textColumn<Refund>('Reason', (r) => humanize(r.reason)),
      statusColumn<Refund>(),
      dateColumn<Refund>('Created', (r) => r.created_at),
    ]}
    drawerTitle="Refund details"
    renderDetails={(r) => (
      <>
        <DetailsDrawer.Hero
          label="To the customer"
          value={formatCurrency(r.amount)}
          badge={<FinanceStatus status={r.status} size="md" />}
        />
        <DetailNote title="Problem" text={r.problem && humanize(r.problem)} variant="danger" />
        {r.missing_amount > 0 && (
          <DetailNote
            title="Amount missing"
            text={`Jèko returned ${formatCurrency(r.missing_amount)} less than the customer is owed. Nothing more is sent automatically.`}
            variant="warning"
          />
        )}
        <DetailRows
          title="Amount"
          rows={[
            ['Paid by the customer', formatCurrency(r.paid_amount)],
            ['Penalty', r.penalty_amount ? formatCurrency(r.penalty_amount) : null],
            [
              `Fees, paid by ${r.fee_paid_by === 'awo' ? 'AWO' : `the ${r.fee_paid_by}`}`,
              formatCurrency(r.fee_amount),
            ],
            [
              'Really returned',
              r.returned_amount === null ? null : formatCurrency(r.returned_amount),
            ],
          ]}
        />
        <DetailRows
          title="Refund"
          rows={[
            ['Booking', <BookingLink id={r.booking_id} />],
            ['Customer', `${r.customer.full_name} · ${r.customer.phone}`],
            ['Reason', humanize(r.reason)],
            ['Sent by', r.method === 'jeko' ? 'Jèko refund' : 'Mobile Money transfer'],
            ['Account', r.account && `${humanize(r.account.operator)} · ${r.account.phone}`],
            ['Created', formatDateTime(r.created_at)],
            ['Completed', r.completed_at && formatDateTime(r.completed_at)],
            ['Decided by', r.decided_by && r.decided_by.full_name],
          ]}
        />
      </>
    )}
    actions={refundActions}
  />
);
