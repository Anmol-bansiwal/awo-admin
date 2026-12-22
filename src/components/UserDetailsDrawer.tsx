import React from 'react';
import { useCustomerDetailsQuery } from '../features/customers/hooks/useCustomers';
import { useProviderDetailsQuery } from '../features/providers/hooks/useProviders';
import { CustomerDetailsView } from '../features/customers/components/CustomerDetailsView';
import { ProviderDetailsView } from '../features/providers/components/ProviderDetailsView';
import { DetailsDrawer } from './DetailsDrawer';
import type { Customer } from '../features/customers/customers.types';
import type { Provider } from '../features/providers/providers.types';
import { useTranslation } from '../i18n';

interface UserDetailsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  userType: 'customer' | 'provider';
  userId: string | null;
  onOpenSuspendModal?: (user: any) => void;
  onOpenReactivateModal?: (user: any) => void;
  onOpenKycModal?: (provider: Provider) => void;
  onOpenChangeLevelModal?: (provider: Provider) => void;
  onOpenClassificationModal?: (provider: Provider) => void;
}

/**
 * Unified slide-over drawer for inspecting either a customer or provider profile by ID.
 * Fetches details lazily only when opened and delegates rendering to feature detail views.
 */
export const UserDetailsDrawer: React.FC<UserDetailsDrawerProps> = ({
  isOpen,
  onClose,
  userType,
  userId,
  onOpenSuspendModal,
  onOpenReactivateModal,
  onOpenKycModal,
  onOpenChangeLevelModal,
  onOpenClassificationModal,
}) => {
  const { t } = useTranslation();
  const isCustomer = userType === 'customer';
  const activeUserId = isOpen && userId ? userId : '';

  const customerQuery = useCustomerDetailsQuery(isCustomer ? activeUserId : '');
  const providerQuery = useProviderDetailsQuery(!isCustomer ? activeUserId : '');

  const activeQuery = isCustomer ? customerQuery : providerQuery;
  const { data: userDetails, isLoading, isError } = activeQuery;

  return (
    <DetailsDrawer
      isOpen={isOpen}
      onClose={onClose}
      title={isCustomer ? t('users.customerDetailsTitle') : t('users.providerDetailsTitle')}
      subtitle={
        isCustomer
          ? t('users.customerDetailsSubtitle')
          : t('users.providerDetailsSubtitle')
      }
      maxWidthClassName="max-w-2xl"
      isLoading={isLoading}
      loadingMessage={isCustomer ? t('users.loadingCustomer') : t('users.loadingProvider')}
      isError={isError || (!isLoading && !userDetails && Boolean(userId))}
      errorMessage={isCustomer ? t('users.customerError') : t('users.providerError')}
    >
      {userDetails && (
        <>
          {isCustomer ? (
            <CustomerDetailsView
              customer={userDetails as Customer}
              onOpenSuspendModal={(cust) => {
                onOpenSuspendModal?.(cust);
              }}
              onOpenReactivateModal={(cust) => {
                onOpenReactivateModal?.(cust);
              }}
              hideBackButton={true}
            />
          ) : (
            <ProviderDetailsView
              provider={userDetails as Provider}
              onOpenSuspendModal={(prov) => {
                onOpenSuspendModal?.(prov);
              }}
              onOpenReactivateModal={(prov) => {
                onOpenReactivateModal?.(prov);
              }}
              onOpenKycModal={onOpenKycModal}
              onOpenChangeLevelModal={onOpenChangeLevelModal}
              onOpenClassificationModal={onOpenClassificationModal}
              hideBackButton={true}
            />
          )}
        </>
      )}
    </DetailsDrawer>
  );
};
