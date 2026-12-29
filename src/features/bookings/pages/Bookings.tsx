import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { bookingApi } from '../../../api/bookingApi';
import type { Booking } from '../bookings.types';
import { BOOKINGS_QUERY_KEY, useBookingsQuery } from '../hooks/useBookings';
import { BookingTable } from '../components/BookingTable';
import { BookingFilters } from '../components/BookingFilters';
import { BookingDetailsDrawer } from '../components/BookingDetailsDrawer';
import { PeriodExportBar } from '../../../components/PeriodExportBar';
import {
  exportBookingsToExcel,
  fetchAllPages,
  filterByPeriod,
  getPeriodCutoff,
  type DatePeriod,
} from '../../../utils/exportExcel';
import { useTranslation } from '../../../i18n';

const PAGE_SIZE = 20;
const VALID_BOOKING_FILTERS = ['all', 'active', 'in_progress', 'pending', 'completed', 'cancelled'];

/**
 * Bookings list page with debounced search, URL-synced status filtering (`?status=...`),
 * paginated table, and a slide-over `BookingDetailsDrawer`.
 */
export const Bookings: React.FC = () => {
  const { t, lang } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlStatus = searchParams.get('status')?.toLowerCase();
  const selectedStatus =
    urlStatus && VALID_BOOKING_FILTERS.includes(urlStatus) ? urlStatus : 'all';

  const [page, setPage] = useState(1);
  const [period, setPeriod] = useState<DatePeriod>('all');
  const [isExporting, setIsExporting] = useState(false);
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

  const isPeriodFiltered = period !== 'all';
  const periodCutoff = useMemo(() => getPeriodCutoff(period), [period]);
  const isActiveView = selectedStatus === 'active';
  const apiStatusParam =
    selectedStatus !== 'all' && selectedStatus !== 'active' ? selectedStatus.toUpperCase() : undefined;
  const queryPage = isActiveView ? 1 : page;
  const queryPageSize = isActiveView ? 100 : PAGE_SIZE;

  const { data, isLoading, isError, refetch } = useBookingsQuery(
    queryPage,
    queryPageSize,
    apiStatusParam,
    debouncedSearch.trim() || undefined
  );
  const allBookingsQuery = useQuery({
    queryKey: [...BOOKINGS_QUERY_KEY, 'all-for-period', apiStatusParam || 'all', debouncedSearch.trim()],
    queryFn: () =>
      fetchAllPages<Booking>((p, ps) =>
        bookingApi.getBookings(p, ps, apiStatusParam, debouncedSearch.trim() || undefined)
      ),
    enabled: isPeriodFiltered,
    staleTime: 60000,
  });

  const handlePeriodChange = (nextPeriod: DatePeriod) => {
    setPeriod(nextPeriod);
    setPage(1);
  };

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

  const rawBookings: Booking[] = isPeriodFiltered
    ? filterByPeriod(allBookingsQuery.data?.items ?? [], periodCutoff)
    : (data?.data || []);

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

  const pagedBookings = isActiveView || isPeriodFiltered
    ? filteredBookings.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
    : filteredBookings;

  // Handle various potential API pagination response formats
  const totalBookings = isActiveView || isPeriodFiltered
    ? filteredBookings.length
    : ((data as { meta?: { total_count?: number } } | undefined)?.meta?.total_count ??
        data?.metadata?.total ??
        filteredBookings.length);

  const effectiveIsLoading = isPeriodFiltered ? allBookingsQuery.isLoading : isLoading;
  const effectiveIsError = isPeriodFiltered ? allBookingsQuery.isError : isError;

  const handleExport = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const source =
        allBookingsQuery.data?.items ??
        (await allBookingsQuery.refetch()).data?.items ??
        rawBookings;
      const byPeriod = filterByPeriod(source, periodCutoff);
      const finalRows = isActiveView
        ? byPeriod.filter((booking) => {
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
        : byPeriod;
      exportBookingsToExcel(lang, period, finalRows);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Period Filter & Excel Export */}
      <PeriodExportBar
        period={period}
        onPeriodChange={handlePeriodChange}
        totalCount={totalBookings}
        isExporting={isExporting}
        isLoading={effectiveIsLoading}
        onExport={handleExport}
      />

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
        isLoading={effectiveIsLoading}
        isError={effectiveIsError}
        errorMessage={t('bookings.list.loadError')}
        onRetry={() => void (isPeriodFiltered ? allBookingsQuery.refetch() : refetch())}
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
