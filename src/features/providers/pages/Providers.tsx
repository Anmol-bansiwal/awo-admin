import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { TrendingUp } from 'lucide-react';
import type { Provider } from '../providers.types';
import {
  PROVIDERS_QUERY_KEY,
  useProvidersQuery,
  useLevelProposalsQuery,
  useSuspendProviderMutation,
  useReactivateProviderMutation,
} from '../hooks/useProviders';
import { ProviderTable } from '../components/ProviderTable';
import { ProviderConfirmModal } from '../components/ProviderConfirmModal';
import { UserDetailsDrawer } from '../../../components/UserDetailsDrawer';
import { ProviderKycModal } from '../components/ProviderKycModal';
import { ChangeLevelModal } from '../components/ChangeLevelModal';
import { ClassificationModal } from '../components/ClassificationModal';
import { ToastAlert, type ToastMessage } from '../../../components/ToastAlert';

const PAGE_SIZE = 20;

/**
 * Main provider management page.
 * - Displays paginated service providers list with live search and Talent level filtering.
 * - Handles account status changes (suspend, reactivate), KYC review modals, and Talent level changes.
 * - Opens provider details slide-over drawer.
 */
export const Providers: React.FC = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null);
  const [modalAction, setModalAction] = useState<'suspend' | 'reactivate'>('suspend');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Drawer State for viewing provider details on the same page
  const [selectedProviderId, setSelectedProviderId] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // KYC Verification Modal State
  const [selectedKycProvider, setSelectedKycProvider] = useState<Provider | null>(null);
  const [isKycOpen, setIsKycOpen] = useState(false);

  // Change Talent Level Modal State
  const [selectedLevelProvider, setSelectedLevelProvider] = useState<Provider | null>(null);
  const [isChangeLevelOpen, setIsChangeLevelOpen] = useState(false);

  // Edit Trade & Years Classification Modal State
  const [selectedClassificationProvider, setSelectedClassificationProvider] =
    useState<Provider | null>(null);
  const [isClassificationOpen, setIsClassificationOpen] = useState(false);

  // Toast notification state
  const [toastMessage, setToastMessage] = useState<ToastMessage | null>(null);

  /**
   * Displays temporary toast notification.
   */
  const showToast = (type: ToastMessage['type'], text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleSearchChange = (q: string) => {
    setSearchQuery(q);
    setPage(1);
  };

  const handleLevelFilterChange = (level: string) => {
    setLevelFilter(level);
    setPage(1);
  };

  const { data, isLoading, isError } = useProvidersQuery(
    page,
    PAGE_SIZE,
    searchQuery.trim() || undefined,
    undefined,
    levelFilter || undefined
  );
  const { data: levelProposals = [] } = useLevelProposalsQuery();
  const suspendMutation = useSuspendProviderMutation();
  const reactivateMutation = useReactivateProviderMutation();

  /**
   * Opens confirmation modal configured for provider suspension.
   */
  const handleOpenSuspendModal = (provider: Provider) => {
    setSelectedProvider(provider);
    setModalAction('suspend');
    setIsModalOpen(true);
  };

  /**
   * Opens confirmation modal configured for provider reactivation.
   */
  const handleOpenReactivateModal = (provider: Provider) => {
    setSelectedProvider(provider);
    setModalAction('reactivate');
    setIsModalOpen(true);
  };

  /**
   * Opens the KYC review modal for a specific provider.
   */
  const handleOpenKycModal = (provider: Provider) => {
    setSelectedKycProvider(provider);
    setIsKycOpen(true);
  };

  /**
   * Opens the Change Level modal for an approved provider.
   */
  const handleOpenChangeLevelModal = (provider: Provider) => {
    setSelectedLevelProvider(provider);
    setIsChangeLevelOpen(true);
  };

  /**
   * Opens the Edit Trade & Years classification modal for an approved provider.
   */
  const handleOpenClassificationModal = (provider: Provider) => {
    setSelectedClassificationProvider(provider);
    setIsClassificationOpen(true);
  };

  /**
   * Opens the slide-over details drawer for a specific provider.
   */
  const handleViewDetails = (provider: Provider) => {
    setSelectedProviderId(provider.id);
    setIsDrawerOpen(true);
  };

  /**
   * Submits the suspend or reactivate mutation for the selected provider.
   */
  const handleConfirmAction = async () => {
    if (!selectedProvider) return;

    try {
      if (modalAction === 'suspend') {
        await suspendMutation.mutateAsync(selectedProvider.id);
        showToast('success', `Provider "${selectedProvider.full_name || selectedProvider.phone}" has been suspended.`);
      } else {
        await reactivateMutation.mutateAsync(selectedProvider.id);
        showToast('success', `Provider "${selectedProvider.full_name || selectedProvider.phone}" has been reactivated.`);
      }
      setIsModalOpen(false);
      setSelectedProvider(null);
    } catch (err: unknown) {
      console.error('Failed to update provider status:', err);
      showToast('error', 'Failed to update provider status. Please try again.');
    }
  };

  const isActionPending = suspendMutation.isPending || reactivateMutation.isPending;

  const rawProviders: Provider[] = data?.data || [];

  // Client-side filter complements server-side search for instant feedback on the current page
  const filteredProviders = searchQuery.trim()
    ? rawProviders.filter((p) => {
        const q = searchQuery.toLowerCase().trim();
        return (
          p.full_name?.toLowerCase().includes(q) ||
          p.email?.toLowerCase().includes(q) ||
          p.phone?.toLowerCase().includes(q)
        );
      })
    : rawProviders;

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      <ToastAlert toast={toastMessage} onClose={() => setToastMessage(null)} />

      {/* Dedicated Provider Management Table */}
      <ProviderTable
        providers={filteredProviders}
        totalProviders={data?.metadata?.total ?? rawProviders.length}
        currentPage={data?.metadata?.page ?? page}
        pageSize={data?.metadata?.page_size ?? PAGE_SIZE}
        onPageChange={setPage}
        isLoading={isLoading}
        isError={isError}
        errorMessage="Unable to load providers right now. Please try again."
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        levelFilter={levelFilter}
        onLevelFilterChange={handleLevelFilterChange}
        headerRightExtra={
          <Link
            to="/providers/level-proposals"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border border-emerald-200 dark:border-emerald-800/50 bg-[#EAF7EC] dark:bg-emerald-950/40 text-[#2E963C] dark:text-emerald-300 hover:bg-[#d8f3dc] dark:hover:bg-emerald-900/50 transition-all shadow-2xs"
          >
            <TrendingUp className="w-3.5 h-3.5 shrink-0" />
            <span>Level Proposals</span>
            {levelProposals.length > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#38B449] text-white tabular-nums">
                {levelProposals.length}
              </span>
            )}
          </Link>
        }
        searchPlaceholder="Search providers..."
        emptyMessage="No providers found."
        onViewDetails={handleViewDetails}
        onOpenSuspendModal={handleOpenSuspendModal}
        onOpenReactivateModal={handleOpenReactivateModal}
        onOpenKycModal={handleOpenKycModal}
        onOpenChangeLevelModal={handleOpenChangeLevelModal}
        onOpenClassificationModal={handleOpenClassificationModal}
      />

      {/* Right-Side Provider Details Drawer */}
      <UserDetailsDrawer
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          setSelectedProviderId(null);
          setIsKycOpen(false);
          setSelectedKycProvider(null);
          setIsChangeLevelOpen(false);
          setSelectedLevelProvider(null);
          setIsClassificationOpen(false);
          setSelectedClassificationProvider(null);
        }}
        userType="provider"
        userId={selectedProviderId}
        onOpenSuspendModal={handleOpenSuspendModal}
        onOpenReactivateModal={handleOpenReactivateModal}
        onOpenKycModal={handleOpenKycModal}
        onOpenChangeLevelModal={handleOpenChangeLevelModal}
        onOpenClassificationModal={handleOpenClassificationModal}
      />

      {/* Provider Verification / KYC Modal */}
      <ProviderKycModal
        isOpen={isKycOpen}
        provider={selectedKycProvider}
        onClose={() => {
          setIsKycOpen(false);
          setSelectedKycProvider(null);
        }}
        onSuccess={(msg) => showToast('success', msg)}
      />

      {/* Change Talent Level Modal */}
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
          if (selectedLevelProvider?.id) {
            queryClient.invalidateQueries({
              queryKey: [...PROVIDERS_QUERY_KEY, 'details', selectedLevelProvider.id],
            });
          }
          queryClient.invalidateQueries({ queryKey: PROVIDERS_QUERY_KEY });
        }}
      />

      {/* Edit Trade & Years Classification Modal */}
      <ClassificationModal
        isOpen={isClassificationOpen}
        provider={selectedClassificationProvider}
        onClose={() => {
          setIsClassificationOpen(false);
          setSelectedClassificationProvider(null);
        }}
        onSuccess={(_updatedProvider, msg) => showToast('success', msg)}
      />

      {/* Provider Action Confirmation Modal */}
      <ProviderConfirmModal
        isOpen={isModalOpen}
        actionType={modalAction}
        provider={selectedProvider}
        isLoading={isActionPending}
        onClose={() => setIsModalOpen(false)}
        onConfirm={handleConfirmAction}
      />
    </div>
  );
};
