import React, { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useBookingDetailsQuery, BOOKINGS_QUERY_KEY } from '../hooks/useBookings';
import { BookingDetailsView } from './BookingDetailsView';
import { DetailsDrawer } from '../../../components/DetailsDrawer';
import { useTranslation } from '../../../i18n';
import type { Booking } from '../bookings.types';

interface BookingDetailsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  bookingId: string | null;
  initialBooking?: Booking | null;
}

/**
 * Slide-over drawer for inspecting a booking's lifecycle progress and parties.
 * Uses `initialBooking` immediately for optimistic display while fetching fresh details,
 * and patches matching records in the TanStack Query bookings list cache once loaded.
 */
export const BookingDetailsDrawer: React.FC<BookingDetailsDrawerProps> = ({
  isOpen,
  onClose,
  bookingId,
  initialBooking,
}) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const activeBookingId = isOpen && bookingId ? bookingId : '';
  const { data: apiBooking, isLoading, isError, error } = useBookingDetailsQuery(activeBookingId);

  // Keep the list cache in sync when fresh details are loaded
  useEffect(() => {
    if (apiBooking) {
      queryClient.setQueriesData({ queryKey: BOOKINGS_QUERY_KEY }, (oldData: any) => {
        if (!oldData) return oldData;
        
        // Handle direct array format
        if (Array.isArray(oldData)) {
          return oldData.map((b: Booking) => (b.id === apiBooking.id ? { ...b, ...apiBooking } : b));
        }
        
        // Handle paginated format { data: Booking[], metadata: ... }
        if (oldData.data && Array.isArray(oldData.data)) {
          return {
            ...oldData,
            data: oldData.data.map((b: Booking) => (b.id === apiBooking.id ? { ...b, ...apiBooking } : b))
          };
        }
        return oldData;
      });
    }
  }, [apiBooking, queryClient]);

  const booking: Booking | undefined = apiBooking || initialBooking || undefined;

  return (
    <DetailsDrawer
      isOpen={isOpen}
      onClose={onClose}
      title={t('bookings.details.drawerTitle')}
      subtitle={t('bookings.details.drawerSubtitle')}
      maxWidthClassName="max-w-3xl"
      isLoading={isLoading && !booking}
      loadingMessage={t('bookings.details.loading')}
      isError={!isLoading && isError && !booking}
      errorMessage={error?.message || t('bookings.details.drawerFetchError')}
    >
      {booking && <BookingDetailsView booking={booking} />}
    </DetailsDrawer>
  );
};
