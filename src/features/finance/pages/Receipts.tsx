import React from 'react';
import { DetailsDrawer } from '../../../components/DetailsDrawer';
import { formatCurrency, formatDate, formatDateTime } from '../../../utils/formatters';
import { BookingLink, DetailRows } from '../components/FinanceDetails';
import { FinanceListPage } from '../components/FinanceListPage';
import type { Receipt } from '../finance.types';
import { humanize } from '../utils/financeFormatters';
import { amountColumn, bookingColumn, dateColumn, textColumn } from '../utils/columns';

export const Receipts: React.FC = () => (
  <FinanceListPage<Receipt>
    title="Receipts"
    description="One receipt per paid booking, numbered in sequence."
    resource="receipts"
    itemName="receipts"
    rowKey={(r) => r.number}
    columns={[
      textColumn<Receipt>('Number', (r) => r.number),
      bookingColumn<Receipt>(),
      textColumn<Receipt>('Customer', (r) => r.customer_name),
      textColumn<Receipt>('Service', (r) => r.service),
      amountColumn<Receipt>('Amount', (r) => r.amount),
      amountColumn<Receipt>('Refunded', (r) => r.refunded_amount),
      dateColumn<Receipt>('Issued', (r) => r.issued_at),
    ]}
    drawerTitle="Receipt"
    renderDetails={(r) => (
      <>
        <DetailsDrawer.Hero label={r.number} value={formatCurrency(r.amount)} />
        <DetailRows
          title="Receipt"
          rows={[
            ['Booking', <BookingLink id={r.booking_id} />],
            ['Customer', r.customer_name],
            ['Service', `${r.service} · ${formatDate(r.job_date)}`],
            ['Refunded since', formatCurrency(r.refunded_amount)],
            ['Payment method', humanize(r.payment_method)],
            ['Jèko reference', r.payment_reference],
            ['Issued', formatDateTime(r.issued_at)],
          ]}
        />
      </>
    )}
  />
);
