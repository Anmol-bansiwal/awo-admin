import React from 'react';
import { Eye } from 'lucide-react';
import type { Booking } from '../bookings.types';
import { ActionMenu, type ActionMenuItem } from '../../../components/ActionMenu';
import { useTranslation } from '../../../i18n';

interface BookingActionsProps {
  booking: Booking;
  onViewDetails: (booking: Booking) => void;
}

/** Row action menu for opening a booking's detail drawer. */
export const BookingActions: React.FC<BookingActionsProps> = ({
  booking,
  onViewDetails,
}) => {
  const { t } = useTranslation();
  const menuItems: ActionMenuItem[] = [
    {
      key: 'view-details',
      label: t('bookings.actions.viewDetails'),
      icon: <Eye className="w-3.5 h-3.5 text-slate-400" />,
      onClick: () => onViewDetails(booking),
    },
  ];

  return (
    <div onClick={(e) => e.stopPropagation()}>
      <ActionMenu items={menuItems} align="right" menuWidthClassName="w-44" />
    </div>
  );
};
