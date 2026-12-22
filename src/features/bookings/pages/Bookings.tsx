import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Booking } from '../bookings.types';
import { useBookingsQuery } from '../hooks/useBookings';
import { BookingTable } from '../components/BookingTable';
import { BookingFilters } from '../components/BookingFilters';
import { BookingDetailsDrawer } from '../components/BookingDetailsDrawer';
import { useTranslation } from '../../../i18n';

const PAGE_SIZE = 20;
const VALID_BOOKING_FILTERS = ['all', 'active', 'in_progress', 'pending', 'completed', 'cancelled'];

/**
 * Bookings list page with debounced search, URL-synced status filtering (`?status=...`),
 * paginated table, and a slide-over `BookingDetailsDrawer`.
 */
export const Bookings: React.FC = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlStatus = searchParams.get('status')?.toLowerCase();
  const selectedStatus =
    urlStatus && VALID_BOOKING_FILTERS.includes(urlStatus) ? urlStatus : 'all';

  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Booking Details Drawer State (slide-over without route change)
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Debounce search query to prevent excessive API calls
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const isActiveView = selectedStatus === 'active';
  const queryPage = isActiveView ? 1 : page;
  const queryPageSize = isActiveView ? 100 : PAGE_SIZE;

  const { data, isLoading, isError, refetch } = useBookingsQuery(
    queryPage,
    queryPageSize,
    selectedStatus !== 'all' && selectedStatus !== 'active' ? selectedStatus.toUpperCase() : undefined,
    debouncedSearch.trim() || undefined
  );

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    setPage(1);
  };

  const handleStatusChange = (status: string) => {
    setPage(1);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (status === 'all') {
        next.delete('status');
      } else {
        next.set('status', status);
      }
      return next;
    });
  };

  const handleViewDetails = (booking: Booking) => {
    setSelectedBooking(booking);
    setIsDrawerOpen(true);
  };

  const rawBookings: Booking[] = data?.data || [];

  // Client-side filter for 'active' combined statuses since backend accepts single status enums
  const filteredBookings = isActiveView
    ? rawBookings.filter((booking) => {
        const normalizedStatus = (booking.status || '').toLowerCase();
        return [
          'active',
          'in_progress',
          'inprogress',
          'en_route',
          'enroute',
          'assigned',
          'accepted',
          'pending',
        ].includes(normalizedStatus);
      })
    : rawBookings;

  const pagedBookings = isActiveView
    ? filteredBookings.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
    : filteredBookings;

  // Handle various potential API pagination response formats
  const totalBookings = isActiveView
    ? filteredBookings.length
    : ((data as { meta?: { total_count?: number } } | undefined)?.meta?.total_count ??
        data?.metadata?.total ??
        filteredBookings.length);

  return (
    <div className="space-y-6">
      {/* Search and Status Filters */}
      <BookingFilters
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        selectedStatus={selectedStatus}
        onStatusChange={handleStatusChange}
      />

      {/* Main Booking List Table */}
      <BookingTable
        bookings={pagedBookings}
        totalBookings={totalBookings}
        currentPage={page}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
        isLoading={isLoading}
        isError={isError}
        errorMessage={t('bookings.list.loadError')}
        onRetry={() => void refetch()}
        onViewDetails={handleViewDetails}
      />

      {/* Right-Side Booking Details Drawer */}
      <BookingDetailsDrawer
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          setSelectedBooking(null);
        }}
        bookingId={selectedBooking?.id ?? null}
        initialBooking={selectedBooking}
      />
    </div>
  );
};
