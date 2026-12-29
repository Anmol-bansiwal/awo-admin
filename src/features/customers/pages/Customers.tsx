import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { customerApi } from '../../../api/customerApi';
import type { Customer } from '../customers.types';
import {
  CUSTOMERS_QUERY_KEY,
  useCustomersQuery,
  useSuspendCustomerMutation,
  useReactivateCustomerMutation,
} from '../hooks/useCustomers';
import { CustomerTable } from '../components/CustomerTable';
import { CustomerConfirmModal } from '../components/CustomerConfirmModal';
import { PeriodExportBar } from '../../../components/PeriodExportBar';
import { UserDetailsDrawer } from '../../../components/UserDetailsDrawer';
import { ToastAlert, type ToastMessage } from '../../../components/ToastAlert';
import {
  exportCustomersToExcel,
  fetchAllPages,
  filterByPeriod,
  getPeriodCutoff,
  type DatePeriod,
} from '../../../utils/exportExcel';
import { useTranslation } from '../../../i18n';

const PAGE_SIZE = 20;

/**
 * Main customer management page.
 * - Displays paginated customers data table with real-time text search.
 * - Allows administrators to suspend or reactivate customer accounts.
 * - Opens customer details slide-over drawer.
 */
export const Customers: React.FC = () => {
  const { t, lang } = useTranslation();
  const [page, setPage] = useState(1);
  const [period, setPeriod] = useState<DatePeriod>('all');
  const [isExporting, setIsExporting] = useState(false);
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

  const isPeriodFiltered = period !== 'all';
  const periodCutoff = useMemo(() => getPeriodCutoff(period), [period]);

  const { data, isLoading, isError, refetch } = useCustomersQuery(page, PAGE_SIZE);
  const allCustomersQuery = useQuery({
    queryKey: [...CUSTOMERS_QUERY_KEY, 'all-for-period'],
    queryFn: () => fetchAllPages<Customer>((p, ps) => customerApi.getCustomers(p, ps)),
    enabled: isPeriodFiltered,
    staleTime: 60000,
  });
  const suspendMutation = useSuspendCustomerMutation();
  const reactivateMutation = useReactivateCustomerMutation();

  const handlePeriodChange = (nextPeriod: DatePeriod) => {
    setPeriod(nextPeriod);
    setPage(1);
  };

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

  // Raw customer list from real backend API (or full paginated cache when period filter is active)
  const rawCustomers: Customer[] = isPeriodFiltered
    ? filterByPeriod(allCustomersQuery.data?.items ?? [], periodCutoff)
    : (data?.data || []);

  const trimmedSearch = searchQuery.trim();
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

  const pagedCustomers = isPeriodFiltered
    ? filteredCustomers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
    : filteredCustomers;

  const totalCustomersCount = isPeriodFiltered || trimmedSearch
    ? filteredCustomers.length
    : (data?.metadata?.total ?? rawCustomers.length);

  const effectiveIsLoading = isPeriodFiltered ? allCustomersQuery.isLoading : isLoading;
  const effectiveIsError = isPeriodFiltered ? allCustomersQuery.isError : isError;

  const handleExport = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const source =
        period === 'all' && allCustomersQuery.data
          ? allCustomersQuery.data.items
          : (await allCustomersQuery.refetch()).data?.items ?? rawCustomers;
      const byPeriod = filterByPeriod(source, periodCutoff);
      const finalRows = trimmedSearch
        ? byPeriod.filter((c) => {
            const q = trimmedSearch.toLowerCase();
            return (
              c.full_name?.toLowerCase().includes(q) ||
              c.email?.toLowerCase().includes(q) ||
              c.phone?.toLowerCase().includes(q)
            );
          })
        : byPeriod;
      exportCustomersToExcel(lang, period, finalRows);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <ToastAlert toast={toastMessage} onClose={() => setToastMessage(null)} />

      {/* Period Filter & Excel Export */}
      <PeriodExportBar
        period={period}
        onPeriodChange={handlePeriodChange}
        totalCount={totalCustomersCount}
        isExporting={isExporting}
        isLoading={effectiveIsLoading}
        onExport={handleExport}
      />

      {/* Customer Data Table */}
      <CustomerTable
        customers={pagedCustomers}
        totalCustomers={totalCustomersCount}
        currentPage={isPeriodFiltered ? page : (data?.metadata?.page ?? page)}
        pageSize={isPeriodFiltered ? PAGE_SIZE : (data?.metadata?.page_size ?? PAGE_SIZE)}
        onPageChange={setPage}
        isLoading={effectiveIsLoading}
        isError={effectiveIsError}
        errorMessage={t('customers.list.loadError')}
        onRetry={() => void (isPeriodFiltered ? allCustomersQuery.refetch() : refetch())}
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
