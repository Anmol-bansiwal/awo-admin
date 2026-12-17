import React from 'react';
import { Link } from 'react-router-dom';
import { DetailsDrawer } from '../../../components/DetailsDrawer';
import { bookingCode } from '../utils/financeFormatters';

export const BookingLink: React.FC<{ id: string }> = ({ id }) => (
  <Link
    to={`/bookings/${id}`}
    onClick={(e) => e.stopPropagation()}
    className="font-mono text-xs font-semibold text-[#38B449] dark:text-emerald-400 hover:underline whitespace-nowrap"
  >
    {bookingCode(id)}
  </Link>
);

/** Rows without a value are left out. */
export const DetailRows: React.FC<{ title: string; rows: [string, React.ReactNode][] }> = ({
  title,
  rows,
}) => (
  <DetailsDrawer.Section title={title}>
    {rows
      .filter(([, value]) => value !== null && value !== undefined)
      .map(([label, value]) => (
        <DetailsDrawer.Row key={label} label={label} value={value} />
      ))}
  </DetailsDrawer.Section>
);

/** For long texts, which a row would cut. */
export const DetailNote: React.FC<{
  title: string;
  text: string | null;
  variant?: 'info' | 'danger' | 'warning';
}> = ({ title, text, variant = 'info' }) =>
  text ? (
    <DetailsDrawer.Callout title={title} variant={variant}>
      <span className="break-words">{text}</span>
    </DetailsDrawer.Callout>
  ) : null;
