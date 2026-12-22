import React from 'react';
import { Calendar, Clock } from 'lucide-react';
import { DataTable, type ColumnDef } from '../../../components/DataTable';
import type { Booking } from '../bookings.types';
import { BookingStatus } from './BookingStatus';
import { BookingActions } from './BookingActions';
import { formatDateTime } from '../../../utils/formatters';
import { useTranslation } from '../../../i18n';

interface BookingTableProps {
  bookings: Booking[];
  totalBookings: number;
  currentPage: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  onViewDetails: (booking: Booking) => void;
}

/** Paginated bookings table normalizing inconsistent customer/provider/service shapes from the API. */
export const BookingTable: React.FC<BookingTableProps> = ({
  bookings,
  totalBookings,
  currentPage,
  pageSize,
  onPageChange,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  onViewDetails,
}) => {
  const { t } = useTranslation();

  const getCustomerName = (booking: Booking) => {
    return (
      booking.customer?.full_name ||
      booking.customer?.name ||
      (booking.customer_id
        ? t('bookings.list.customerIdFallback', { id: booking.customer_id.slice(0, 6) })
        : t('bookings.list.notSpecified'))
    );
  };

  const getProviderName = (booking: Booking) => {
    return (
      booking.provider?.full_name ||
      booking.provider?.name ||
      (booking.provider_id
        ? t('bookings.list.providerIdFallback', { id: booking.provider_id.slice(0, 6) })
        : t('bookings.list.unassigned'))
    );
  };

  const getServiceName = (booking: Booking) => {
    if (typeof booking.service === 'string') return booking.service;
    return (
      booking.service?.name ||
      booking.service?.title ||
      booking.service_name ||
      booking.category_name ||
      t('bookings.list.standardService')
    );
  };

  const getAmountDisplay = (booking: Booking) => {
    const amount = booking.amount ?? booking.total_amount ?? booking.escrow?.amount;
    const currency = booking.currency || booking.escrow?.currency || '€';
    if (amount === undefined || amount === null) return null;
    const numericAmount = typeof amount === 'number' ? amount : Number(amount);
    return `${currency}${!Number.isNaN(numericAmount) ? numericAmount.toFixed(2) : amount}`;
  };

  const columns: ColumnDef<Booking>[] = [
    {
      key: 'booking_code',
      header: t('bookings.list.columns.booking'),
      render: (booking) => {
        const bookingCode =
          booking.booking_code || booking.reference_number || `#${booking.id.slice(0, 8)}`;
        return (
          <div>
            <div className="font-bold text-slate-900 dark:text-white group-hover:text-[#38B449] dark:group-hover:text-emerald-400 transition-colors flex items-center gap-1.5">
              <span>{bookingCode}</span>
            </div>
            <div className="text-[11px] text-slate-400 dark:text-slate-500 font-medium flex items-center gap-1 mt-0.5">
              <Clock className="w-3 h-3 text-slate-300 dark:text-slate-600" />
              <span>{formatDateTime(booking.created_at || booking.scheduled_at)}</span>
            </div>
          </div>
        );
      },
    },
    {
      key: 'customer',
      header: t('bookings.list.columns.customer'),
      render: (booking) => {
        const customerName = getCustomerName(booking);
        return (
          <div className="min-w-0">
            <div className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[140px]">
              {customerName}
            </div>
            {booking.customer?.phone && (
              <div className="text-[11px] text-slate-400 dark:text-slate-500 truncate max-w-[140px]">
                {booking.customer.phone}
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: 'provider',
      header: t('bookings.list.columns.provider'),
      render: (booking) => {
        const providerName = getProviderName(booking);
        const isUnassigned = !booking.provider && !booking.provider_id;
        return (
          <div className="min-w-0">
            <div
              className={`font-semibold truncate max-w-[140px] ${
                isUnassigned
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-slate-800 dark:text-slate-200'
              }`}
            >
              {providerName}
            </div>
            {booking.provider?.category && (
              <div className="text-[11px] text-slate-400 dark:text-slate-500 truncate max-w-[140px]">
                {booking.provider.category}
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: 'service',
      header: t('bookings.list.columns.service'),
      render: (booking) => (
        <div>
          <div className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[160px]">
            {getServiceName(booking)}
          </div>
          {booking.service_address || booking.address || booking.location?.address ? (
            <div className="text-[11px] text-slate-400 dark:text-slate-500 truncate max-w-[160px]">
              {booking.service_address || booking.address || booking.location?.address}
            </div>
          ) : null}
        </div>
      ),
    },
    {
      key: 'amount',
      header: t('bookings.list.columns.price'),
      render: (booking) => {
        const amount = getAmountDisplay(booking);
        return amount ? (
          <div>
            <span className="font-bold text-slate-900 dark:text-white">{amount}</span>
          </div>
        ) : (
          <span className="text-slate-400 dark:text-slate-500 font-normal">—</span>
        );
      },
    },
    {
      key: 'status',
      header: t('bookings.list.columns.status'),
      render: (booking) => <BookingStatus status={booking.status} size="sm" />,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (booking) => (
        <div onClick={(e) => e.stopPropagation()}>
          <BookingActions booking={booking} onViewDetails={onViewDetails} />
        </div>
      ),
    },
  ];

  return (
    <DataTable<Booking>
      data={bookings}
      columns={columns}
      keyExtractor={(b) => b.id}
      onRowClick={onViewDetails}
      isLoading={isLoading}
      loadingMessage={t('bookings.list.loading')}
      isError={isError}
      errorMessage={errorMessage}
      onRetry={onRetry}
      emptyTitle={t('bookings.list.emptyTitle')}
      emptyMessage={t('bookings.list.emptyMessage')}
      emptyIcon={<Calendar className="w-7 h-7 text-slate-400 dark:text-slate-500" />}
      pagination={{
        currentPage,
        pageSize,
        totalItems: totalBookings,
        onPageChange,
        itemName: t('bookings.list.itemName'),
      }}
    />
  );
};
