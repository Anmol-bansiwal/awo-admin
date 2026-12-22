import React from 'react';
import type { Customer } from '../customers.types';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { useTranslation } from '../../../i18n';

interface CustomerConfirmModalProps {
  isOpen: boolean;
  actionType: 'suspend' | 'reactivate';
  customer: Customer | null;
  isLoading: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

/** Confirmation dialog for suspending or reactivating a customer account. */
export const CustomerConfirmModal: React.FC<CustomerConfirmModalProps> = ({
  isOpen,
  actionType,
  customer,
  isLoading,
  onClose,
  onConfirm,
}) => {
  const { t } = useTranslation();
  if (!customer) return null;

  const isSuspend = actionType === 'suspend';

  return (
    <ConfirmModal
      isOpen={isOpen}
      title={
        isSuspend
          ? t('customers.confirm.suspendTitle')
          : t('customers.confirm.reactivateTitle')
      }
      variant={isSuspend ? 'danger' : 'success'}
      confirmText={
        isSuspend
          ? t('customers.confirm.suspendConfirm')
          : t('customers.confirm.reactivateConfirm')
      }
      isLoading={isLoading}
      onClose={onClose}
      onConfirm={onConfirm}
      description={t(
        isSuspend
          ? 'customers.confirm.suspendDesc'
          : 'customers.confirm.reactivateDesc',
        { name: customer.full_name || '', email: customer.email || '' }
      )}
    />
  );
};
