import React from 'react';
import type { BookingStatus as BookingStatusType } from '../bookings.types';
import { StatusBadge, type StatusBadgeVariant } from '../../../components/StatusBadge';
import { useTranslation } from '../../../i18n';

interface BookingStatusProps {
  status: BookingStatusType | string;
  size?: 'sm' | 'md';
  className?: string;
}

/** Maps raw backend booking statuses to semantic badge colors, labels, and live pulse indicators. */
export const BookingStatus: React.FC<BookingStatusProps> = ({
  status,
  size = 'md',
  className = '',
}) => {
  const { t } = useTranslation();
  const normalizedStatus = (status || '').toUpperCase();

  let variant: StatusBadgeVariant;
  let pulseDot = false;
  let displayLabel: string;

  switch (normalizedStatus) {
    case 'COMPLETED':
      variant = 'success';
      displayLabel = t('bookings.status.completed');
      break;

    case 'IN_PROGRESS':
    case 'INPROGRESS':
      variant = 'info';
      pulseDot = true;
      displayLabel = t('bookings.status.in_progress');
      break;

    case 'EN_ROUTE':
    case 'ENROUTE':
      variant = 'indigo';
      pulseDot = true;
      displayLabel = t('bookings.status.en_route');
      break;

    case 'ACTIVE':
      variant = 'success';
      pulseDot = true;
      displayLabel = t('bookings.status.active');
      break;

    case 'PENDING':
      variant = 'warning';
      displayLabel = t('bookings.status.pending');
      break;

    case 'ACCEPTED':
      variant = 'teal';
      displayLabel = t('bookings.status.accepted');
      break;

    case 'ASSIGNED':
      variant = 'sky';
      displayLabel = t('bookings.status.assigned');
      break;

    case 'CANCELLED':
    case 'CANCELED':
      variant = 'danger';
      displayLabel = t('bookings.status.cancelled');
      break;

    case 'REJECTED':
      variant = 'danger';
      displayLabel = t('bookings.status.rejected');
      break;

    default:
      variant = 'neutral';
      displayLabel = status || t('bookings.status.unknown');
      break;
  }

  return (
    <StatusBadge
      label={displayLabel}
      variant={variant}
      dot={true}
      pulseDot={pulseDot}
      shape="pill"
      size={size}
      uppercase={false}
      className={className}
    />
  );
};

