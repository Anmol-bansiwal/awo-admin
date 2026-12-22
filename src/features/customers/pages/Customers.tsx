import React, { useState } from 'react';
import type { Customer } from '../customers.types';
import {
  useCustomersQuery,
  useSuspendCustomerMutation,
  useReactivateCustomerMutation,
} from '../hooks/useCustomers';
import { CustomerTable } from '../components/CustomerTable';
import { CustomerConfirmModal } from '../components/CustomerConfirmModal';
import { UserDetailsDrawer } from '../../../components/UserDetailsDrawer';
import { ToastAlert, type ToastMessage } from '../../../components/ToastAlert';
import { useTranslation } from '../../../i18n';

const PAGE_SIZE = 20;

/**
 * Main customer management page.
 * - Displays paginated customers data table with real-time text search.
 * - Allows administrators to suspend or reactivate customer accounts.
 * - Opens customer details slide-over drawer.
 */
export const Customers: React.FC = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [modalAction, setModalAction] = useState<'suspend' | 'reactivate'>('suspend');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Drawer State for viewing customer details on the same page
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<ToastMessage | null>(null);

  const showToast = (type: ToastMessage['type'], text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const { data, isLoading, isError, refetch } = useCustomersQuery(page, PAGE_SIZE);
  const suspendMutation = useSuspendCustomerMutation();
  const reactivateMutation = useReactivateCustomerMutation();

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    setPage(1);
  };

  /**
   * Opens confirmation modal configured for account suspension.
   */
  const handleOpenSuspendModal = (customer: Customer) => {
    setSelectedCustomer(customer);
    setModalAction('suspend');
    setIsModalOpen(true);
  };

  /**
   * Opens confirmation modal configured for account reactivation.
   */
  const handleOpenReactivateModal = (customer: Customer) => {
    setSelectedCustomer(customer);
    setModalAction('reactivate');
    setIsModalOpen(true);
  };

  /**
   * Opens the slide-over details drawer for a specific customer.
   */
  const handleViewDetails = (customer: Customer) => {
    setSelectedCustomerId(customer.id);
    setIsDrawerOpen(true);
  };

  /**
   * Submits the suspend or reactivate mutation to the backend.
   */
  const handleConfirmAction = async () => {
    if (!selectedCustomer) return;

    try {
      const displayName =
        selectedCustomer.full_name ||
        selectedCustomer.phone ||
        t('customers.details.customerFallback');
      if (modalAction === 'suspend') {
        await suspendMutation.mutateAsync(selectedCustomer.id);
        showToast('success', t('customers.list.suspendedToast', { name: displayName }));
      } else {
        await reactivateMutation.mutateAsync(selectedCustomer.id);
        showToast('success', t('customers.list.reactivatedToast', { name: displayName }));
      }
      setIsModalOpen(false);
      setSelectedCustomer(null);
    } catch (err: unknown) {
      console.error('Failed customer action:', err);
      showToast('error', t('customers.list.statusUpdateError'));
    }
  };

  const isActionPending = suspendMutation.isPending || reactivateMutation.isPending;

  // Raw customer list from real backend API
  const rawCustomers: Customer[] = data?.data || [];

  const trimmedSearch = searchQuery.trim();
  // Client-side search filtering across the current page of customer records
  const filteredCustomers = trimmedSearch
    ? rawCustomers.filter((c) => {
        const q = trimmedSearch.toLowerCase();
        return (
          c.full_name?.toLowerCase().includes(q) ||
          c.email?.toLowerCase().includes(q) ||
          c.phone?.toLowerCase().includes(q)
        );
      })
    : rawCustomers;

  const totalCustomersCount = trimmedSearch
    ? filteredCustomers.length
    : (data?.metadata?.total ?? rawCustomers.length);

  return (
    <div className="space-y-6">
      <ToastAlert toast={toastMessage} onClose={() => setToastMessage(null)} />

      {/* Customer Data Table */}
      <CustomerTable
        customers={filteredCustomers}
        totalCustomers={totalCustomersCount}
        currentPage={data?.metadata?.page ?? page}
        pageSize={data?.metadata?.page_size ?? PAGE_SIZE}
        onPageChange={setPage}
        isLoading={isLoading}
        isError={isError}
        errorMessage={t('customers.list.loadError')}
        onRetry={() => void refetch()}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onOpenSuspendModal={handleOpenSuspendModal}
        onOpenReactivateModal={handleOpenReactivateModal}
        onViewDetails={handleViewDetails}
      />

      {/* Right-Side Details Drawer */}
      <UserDetailsDrawer
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          setSelectedCustomerId(null);
        }}
        userType="customer"
        userId={selectedCustomerId}
        onOpenSuspendModal={handleOpenSuspendModal}
        onOpenReactivateModal={handleOpenReactivateModal}
      />

      {/* Suspend / Reactivate Confirmation Modal */}
      <CustomerConfirmModal
        isOpen={isModalOpen}
        actionType={modalAction}
        customer={selectedCustomer}
        isLoading={isActionPending}
        onClose={() => setIsModalOpen(false)}
        onConfirm={handleConfirmAction}
      />
    </div>
  );
};
