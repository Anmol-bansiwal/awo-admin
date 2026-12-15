import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, RotateCcw } from 'lucide-react';
import type { Customer } from '../customers.types';
import {
  useCustomerDetailsQuery,
  useSuspendCustomerMutation,
  useReactivateCustomerMutation,
} from '../hooks/useCustomers';
import { CustomerDetailsView } from '../components/CustomerDetailsView';
import { CustomerConfirmModal } from '../components/CustomerConfirmModal';
import { AwoLoader } from '../../../components/AwoLoader';
import { ToastAlert, type ToastMessage } from '../../../components/ToastAlert';

/** Route page (`/customers/:id`) displaying a single customer's profile and status confirmation modal. */
export const CustomerDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [modalAction, setModalAction] = useState<'suspend' | 'reactivate'>('suspend');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<ToastMessage | null>(null);

  const showToast = (type: ToastMessage['type'], text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const { data: customer, isLoading, isError, refetch } = useCustomerDetailsQuery(id || '');
  const suspendMutation = useSuspendCustomerMutation();
  const reactivateMutation = useReactivateCustomerMutation();

  const handleOpenSuspendModal = (cust: Customer) => {
    setSelectedCustomer(cust);
    setModalAction('suspend');
    setIsModalOpen(true);
  };

  const handleOpenReactivateModal = (cust: Customer) => {
    setSelectedCustomer(cust);
    setModalAction('reactivate');
    setIsModalOpen(true);
  };

  const handleConfirmAction = async () => {
    if (!selectedCustomer) return;

    try {
      const displayName = selectedCustomer.full_name || selectedCustomer.phone || 'Customer';
      if (modalAction === 'suspend') {
        await suspendMutation.mutateAsync(selectedCustomer.id);
        showToast('success', `Customer "${displayName}" has been suspended.`);
      } else {
        await reactivateMutation.mutateAsync(selectedCustomer.id);
        showToast('success', `Customer "${displayName}" has been reactivated.`);
      }
      setIsModalOpen(false);
      setSelectedCustomer(null);
    } catch (err: unknown) {
      console.error('Failed action:', err);
      showToast('error', 'Failed to update customer status. Please try again.');
    }
  };

  const isActionPending = suspendMutation.isPending || reactivateMutation.isPending;

  if (isLoading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center">
        <AwoLoader size="sm" message="Loading customer details..." />
      </div>
    );
  }

  if (isError || !customer) {
    return (
      <div className="py-16 px-6 flex flex-col items-center justify-center text-center max-w-md mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <AlertCircle className="w-10 h-10 text-rose-500" />
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {isError ? 'Unable to Load Customer' : 'Customer Not Found'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            The requested customer profile could not be retrieved right now.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {isError && (
            <button
              type="button"
              onClick={() => void refetch()}
              className="inline-flex items-center space-x-2 px-4 py-2 bg-[#38B449] hover:opacity-95 text-white text-xs font-semibold rounded-xl transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/customers')}
            className="inline-flex items-center space-x-2 px-4 py-2 bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Customer List</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {toastMessage && (
        <div className="mb-4">
          <ToastAlert toast={toastMessage} onClose={() => setToastMessage(null)} />
        </div>
      )}

      <CustomerDetailsView
        customer={customer}
        onOpenSuspendModal={handleOpenSuspendModal}
        onOpenReactivateModal={handleOpenReactivateModal}
      />

      <CustomerConfirmModal
        isOpen={isModalOpen}
        actionType={modalAction}
        customer={selectedCustomer}
        isLoading={isActionPending}
        onClose={() => setIsModalOpen(false)}
        onConfirm={handleConfirmAction}
      />
    </>
  );
};
