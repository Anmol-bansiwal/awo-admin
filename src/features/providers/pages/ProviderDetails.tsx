import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import type { Provider } from '../providers.types';
import {
  PROVIDERS_QUERY_KEY,
  useProviderDetailsQuery,
  useSuspendProviderMutation,
  useReactivateProviderMutation,
} from '../hooks/useProviders';
import { ProviderDetailsView } from '../components/ProviderDetailsView';
import { ProviderConfirmModal } from '../components/ProviderConfirmModal';
import { ProviderKycModal } from '../components/ProviderKycModal';
import { ChangeLevelModal } from '../components/ChangeLevelModal';
import { ClassificationModal } from '../components/ClassificationModal';
import { AwoLoader } from '../../../components/AwoLoader';
import { ToastAlert, type ToastMessage } from '../../../components/ToastAlert';
import { useTranslation } from '../../../i18n';

/** Route page (`/providers/:id`) displaying a single provider's profile, KYC modal, level modal, and status modal. */
export const ProviderDetails: React.FC = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null);
  const [modalAction, setModalAction] = useState<'suspend' | 'reactivate'>('suspend');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // KYC State
  const [selectedKycProvider, setSelectedKycProvider] = useState<Provider | null>(null);
  const [isKycOpen, setIsKycOpen] = useState(false);

  // Change Level State
  const [selectedLevelProvider, setSelectedLevelProvider] = useState<Provider | null>(null);
  const [isChangeLevelOpen, setIsChangeLevelOpen] = useState(false);

  // Edit Classification State
  const [selectedClassificationProvider, setSelectedClassificationProvider] =
    useState<Provider | null>(null);
  const [isClassificationOpen, setIsClassificationOpen] = useState(false);

  // Toast feedback state
  const [toastMessage, setToastMessage] = useState<ToastMessage | null>(null);

  const showToast = (type: ToastMessage['type'], text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const { data: provider, isLoading, isError } = useProviderDetailsQuery(id || '');
  const suspendMutation = useSuspendProviderMutation();
  const reactivateMutation = useReactivateProviderMutation();

  const handleOpenSuspendModal = (prov: Provider) => {
    setSelectedProvider(prov);
    setModalAction('suspend');
    setIsModalOpen(true);
  };

  const handleOpenReactivateModal = (prov: Provider) => {
    setSelectedProvider(prov);
    setModalAction('reactivate');
    setIsModalOpen(true);
  };

  const handleOpenKycModal = (prov: Provider) => {
    setSelectedKycProvider(prov);
    setIsKycOpen(true);
  };

  const handleOpenChangeLevelModal = (prov: Provider) => {
    setSelectedLevelProvider(prov);
    setIsChangeLevelOpen(true);
  };

  const handleOpenClassificationModal = (prov: Provider) => {
    setSelectedClassificationProvider(prov);
    setIsClassificationOpen(true);
  };

  const handleConfirmAction = async () => {
    if (!selectedProvider) return;

    try {
      if (modalAction === 'suspend') {
        await suspendMutation.mutateAsync(selectedProvider.id);
        showToast(
          'success',
          t('providers.list.suspendedToast', {
            name: selectedProvider.full_name || selectedProvider.phone,
          })
        );
      } else {
        await reactivateMutation.mutateAsync(selectedProvider.id);
        showToast(
          'success',
          t('providers.list.reactivatedToast', {
            name: selectedProvider.full_name || selectedProvider.phone,
          })
        );
      }
      setIsModalOpen(false);
      setSelectedProvider(null);
    } catch (err: unknown) {
      console.error('Failed to update provider status:', err);
      showToast('error', t('providers.list.statusUpdateError'));
    }
  };

  const isActionPending = suspendMutation.isPending || reactivateMutation.isPending;

  if (isLoading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center">
        <AwoLoader size="sm" message={t('providers.details.loading')} />
      </div>
    );
  }

  if (isError || !provider) {
    return (
      <div className="py-16 px-6 flex flex-col items-center justify-center text-center max-w-md mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <AlertCircle className="w-10 h-10 text-rose-500" />
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {isError ? t('providers.details.unableToLoad') : t('providers.details.notFound')}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t('providers.details.fetchError')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/providers')}
          className="inline-flex items-center space-x-2 px-4 py-2 bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 dark:hover:bg-slate-700 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t('providers.details.backToList')}</span>
        </button>
      </div>
    );
  }

  return (
    <>
      {/* Toast Notification */}
      {toastMessage && (
        <div className="mb-4">
          <ToastAlert toast={toastMessage} onClose={() => setToastMessage(null)} />
        </div>
      )}

      <ProviderDetailsView
        provider={provider}
        onOpenSuspendModal={handleOpenSuspendModal}
        onOpenReactivateModal={handleOpenReactivateModal}
        onOpenKycModal={handleOpenKycModal}
        onOpenChangeLevelModal={handleOpenChangeLevelModal}
        onOpenClassificationModal={handleOpenClassificationModal}
      />

      <ProviderKycModal
        isOpen={isKycOpen}
        provider={selectedKycProvider}
        onClose={() => {
          setIsKycOpen(false);
          setSelectedKycProvider(null);
        }}
        onSuccess={(msg) => showToast('success', msg)}
      />

      <ChangeLevelModal
        isOpen={isChangeLevelOpen}
        provider={selectedLevelProvider}
        onClose={() => {
          setIsChangeLevelOpen(false);
          setSelectedLevelProvider(null);
        }}
        onSuccess={(_updatedProvider, msg) => showToast('success', msg)}
        onConcurrentChange={(msg) => {
          showToast('error', msg);
          if (id) {
            queryClient.invalidateQueries({ queryKey: [...PROVIDERS_QUERY_KEY, 'details', id] });
          }
        }}
      />

      <ClassificationModal
        isOpen={isClassificationOpen}
        provider={selectedClassificationProvider}
        onClose={() => {
          setIsClassificationOpen(false);
          setSelectedClassificationProvider(null);
        }}
        onSuccess={(_updatedProvider, msg) => showToast('success', msg)}
      />

      <ProviderConfirmModal
        isOpen={isModalOpen}
        actionType={modalAction}
        provider={selectedProvider}
        isLoading={isActionPending}
        onClose={() => setIsModalOpen(false)}
        onConfirm={handleConfirmAction}
      />
    </>
  );
};
