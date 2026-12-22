import React from 'react';
import type { ColumnDef } from '../../../components/DataTable';
import { formatCurrency, formatDateTime } from '../../../utils/formatters';
import { BookingLink } from '../components/FinanceDetails';
import { FinanceStatus } from '../components/FinanceStatus';
import type { Person } from '../finance.types';

/** Columns shared by the finance lists. */
export const bookingColumn = <T extends { booking_id: string }>(header = 'Booking'): ColumnDef<T> => ({
  key: 'booking',
  header,
  render: (item) => <BookingLink id={item.booking_id} />,
});

export const personColumn = <T,>(header: string, pick: (item: T) => Person): ColumnDef<T> => ({
  key: header,
  header,
  render: (item) => {
    const person = pick(item);
    return (
      <div className="min-w-0 max-w-[150px] text-xs">
        <span className="font-semibold text-slate-900 dark:text-white block truncate">
          {person.full_name}
        </span>
        <span className="text-[10px] text-slate-500 dark:text-slate-400">{person.phone}</span>
      </div>
    );
  },
});

export const amountColumn = <T,>(header: string, pick: (item: T) => number): ColumnDef<T> => ({
  key: header,
  header,
  className: 'whitespace-nowrap font-bold text-xs text-slate-900 dark:text-white',
  render: (item) => formatCurrency(pick(item)),
});

export const textColumn = <T,>(
  header: string,
  pick: (item: T) => React.ReactNode
): ColumnDef<T> => ({
  key: header,
  header,
  className: 'text-xs text-slate-700 dark:text-slate-300 max-w-[220px] truncate',
  render: pick,
});

export const dateColumn = <T,>(header: string, pick: (item: T) => string | null): ColumnDef<T> => ({
  key: header,
  header,
  className: 'whitespace-nowrap text-[11px] text-slate-500 dark:text-slate-400',
  render: (item) => formatDateTime(pick(item)),
});

export const statusColumn = <T extends { status: string }>(header = 'Status'): ColumnDef<T> => ({
  key: 'status',
  header,
  className: 'whitespace-nowrap',
  render: (item) => <FinanceStatus status={item.status} />,
});
