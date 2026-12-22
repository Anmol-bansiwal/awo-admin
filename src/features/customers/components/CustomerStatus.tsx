import React from 'react';
import type { CustomerStatus as CustomerStatusType } from '../customers.types';
import { StatusBadge } from '../../../components/StatusBadge';
import { useTranslation } from '../../../i18n';

interface CustomerStatusProps {
  status: CustomerStatusType | string;
  className?: string;
}

/** Renders a normalized ACTIVE / SUSPENDED status badge for a customer. */
export const CustomerStatusBadge: React.FC<CustomerStatusProps> = ({ status, className = '' }) => {
  const { t } = useTranslation();
  const isApproved = (status || '').toString().toUpperCase() === 'ACTIVE';

  return (
    <StatusBadge
      label={isApproved ? t('customers.status.active') : t('customers.status.suspended')}
      variant={isApproved ? 'success' : 'danger'}
      className={className}
    />
  );
};

