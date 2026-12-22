import React from 'react';
import type { Provider } from '../providers.types';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { useTranslation } from '../../../i18n';

interface ProviderConfirmModalProps {
  isOpen: boolean;
  actionType: 'suspend' | 'reactivate';
  provider: Provider | null;
  isLoading?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

/** Confirmation dialog for suspending or reactivating a provider account. */
export const ProviderConfirmModal: React.FC<ProviderConfirmModalProps> = ({
  isOpen,
  actionType,
  provider,
  isLoading = false,
  onClose,
  onConfirm,
}) => {
  const { t } = useTranslation();
  if (!provider) return null;

  const isSuspend = actionType === 'suspend';
  const displayName = provider.full_name || provider.phone || t('providers.confirm.thisProvider');
  const contactPart = provider.email ? ` (${provider.email})` : '';

  return (
    <ConfirmModal
      isOpen={isOpen}
      title={
        isSuspend
          ? t('providers.confirm.suspendTitle')
          : t('providers.confirm.reactivateTitle')
      }
      variant={isSuspend ? 'danger' : 'success'}
      confirmText={
        isSuspend
          ? t('providers.confirm.suspendConfirm')
          : t('providers.confirm.reactivateConfirm')
      }
      isLoading={isLoading}
      onClose={onClose}
      onConfirm={onConfirm}
      description={t(
        isSuspend
          ? 'providers.confirm.suspendDesc'
          : 'providers.confirm.reactivateDesc',
        { name: displayName, contact: contactPart }
      )}
    />
  );
};
