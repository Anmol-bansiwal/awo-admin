import React from 'react';
import type { Customer } from '../customers.types';
import { CustomerStatusBadge } from './CustomerStatus';
import { CustomerActions } from './CustomerActions';
import { UserTable } from '../../../components/UserTable';
import { useTranslation } from '../../../i18n';

interface CustomerTableProps {
  customers: Customer[];
  totalCustomers: number;
  currentPage: number;
  pageSize: number;
  onPageChange: (newPage: number) => void;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onOpenSuspendModal: (customer: Customer) => void;
  onOpenReactivateModal: (customer: Customer) => void;
  onViewDetails?: (customer: Customer) => void;
}

/** Customer directory table wrapper configuring `UserTable` with customer badges and actions. */
export const CustomerTable: React.FC<CustomerTableProps> = ({
  customers,
  totalCustomers,
  currentPage,
  pageSize,
  onPageChange,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  searchQuery,
  onSearchChange,
  onOpenSuspendModal,
  onOpenReactivateModal,
  onViewDetails,
}) => {
  const { t } = useTranslation();
  return (
    <UserTable<Customer>
      items={customers}
      totalItems={totalCustomers}
      currentPage={currentPage}
      pageSize={pageSize}
      onPageChange={onPageChange}
      isLoading={isLoading}
      isError={isError}
      errorMessage={errorMessage}
      onRetry={onRetry}
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      searchPlaceholder={t('customers.list.searchPlaceholder')}
      emptyMessage={t('customers.list.emptyMessage')}
      onUserClick={onViewDetails}
      renderStatus={(customer) => <CustomerStatusBadge status={customer.status} />}
      renderActions={(customer) => (
        <CustomerActions
          customer={customer}
          onOpenSuspendModal={onOpenSuspendModal}
          onOpenReactivateModal={onOpenReactivateModal}
          onViewDetails={onViewDetails}
        />
      )}
    />
  );
};
