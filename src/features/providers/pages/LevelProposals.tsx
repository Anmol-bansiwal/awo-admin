import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  Ban,
  Briefcase,
  CheckCircle2,
  Crown,
  Loader2,
  Star,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import type { LevelProposal, ProposalDirection } from '../providers.types';
import {
  useApproveLevelProposalMutation,
  useLevelProposalsQuery,
  useRejectLevelProposalMutation,
} from '../hooks/useProviders';
import { ProviderLevelBadge } from '../components/ProviderStatus';
import { StatusBadge } from '../../../components/StatusBadge';
import { DataTable, type ColumnDef } from '../../../components/DataTable';
import { ToastAlert, type ToastMessage } from '../../../components/ToastAlert';
import { formatDateTime } from '../../../utils/formatters';
import { ApiError, getApiErrorCode } from '../../../api/apiUtils';

type ProposalModalMode = 'approve' | 'reject';

const DirectionBadge: React.FC<{ direction: ProposalDirection | string }> = ({ direction }) => {
  const isDemotion = direction === 'demotion';
  return (
    <StatusBadge
      label={isDemotion ? 'Demotion' : 'Promotion'}
      variant={isDemotion ? 'danger' : 'success'}
      icon={
        isDemotion ? (
          <TrendingDown className="w-3 h-3 shrink-0" />
        ) : (
          <TrendingUp className="w-3 h-3 shrink-0" />
        )
      }
      shape="pill"
      uppercase={false}
    />
  );
};

/**
 * Admin screen (`GET /api/v1/admin/providers/level-proposals`) listing pending level proposals.
 * Preserves backend-provided sort order and handles proposal-level Approve (optional note)
 * and Reject (mandatory reason) flows with updated-list cache replacement.
 */
export const LevelProposals: React.FC = () => {
  const navigate = useNavigate();
  const {
    data: proposals = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useLevelProposalsQuery();

  const approveMutation = useApproveLevelProposalMutation();
  const rejectMutation = useRejectLevelProposalMutation();

  const [selectedProposal, setSelectedProposal] = useState<LevelProposal | null>(null);
  const [modalMode, setModalMode] = useState<ProposalModalMode>('approve');
  const [textInput, setTextInput] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<ToastMessage | null>(null);
  const submittingRef = useRef(false);

  const isSubmitting = approveMutation.isPending || rejectMutation.isPending;

  const showToast = (type: ToastMessage['type'], text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  const openModal = (proposal: LevelProposal, mode: ProposalModalMode) => {
    setSelectedProposal(proposal);
    setModalMode(mode);
    setTextInput('');
    setModalError(null);
  };

  const closeModal = () => {
    if (isSubmitting) return;
    setSelectedProposal(null);
    setTextInput('');
    setModalError(null);
  };

  useEffect(() => {
    if (!selectedProposal) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        setSelectedProposal(null);
        setTextInput('');
        setModalError(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedProposal, isSubmitting]);

  const trimmedText = textInput.trim();
  const textLength = trimmedText.length;

  const isInputValid =
    modalMode === 'approve'
      ? textLength === 0 || (textLength >= 3 && textLength <= 500)
      : textLength >= 3 && textLength <= 500;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProposal || submittingRef.current) return;

    if (!isInputValid) {
      setModalError(
        modalMode === 'reject'
          ? 'Please enter a rejection reason between 3 and 500 characters.'
          : 'Note must be between 3 and 500 characters when provided.'
      );
      return;
    }

    setModalError(null);
    submittingRef.current = true;

    try {
      if (modalMode === 'approve') {
        await approveMutation.mutateAsync({
          proposalId: selectedProposal.id,
          providerId: selectedProposal.provider_id,
          ...(trimmedText ? { payload: { note: trimmedText } } : {}),
        });
      } else {
        await rejectMutation.mutateAsync({
          proposalId: selectedProposal.id,
          payload: { reason: trimmedText },
        });
      }
    } catch (err: unknown) {
      console.error(`Failed to ${modalMode} level proposal:`, err);
      const code = getApiErrorCode(err);

      if (code === 'validation_error') {
        setModalError(
          modalMode === 'reject'
            ? 'Please enter a valid rejection reason (3–500 characters).'
            : 'Please enter a valid note (3–500 characters) or leave it blank.'
        );
        return;
      }

      if (code === 'proposal_not_found') {
        setSelectedProposal(null);
        setTextInput('');
        showToast('error', 'Proposal not found. List refreshed.');
        void refetch();
        return;
      }

      if (code === 'proposal_not_pending') {
        setSelectedProposal(null);
        setTextInput('');
        showToast('info', 'Already handled');
        void refetch();
        return;
      }

      if (code === 'level_changed_concurrently') {
        setSelectedProposal(null);
        setTextInput('');
        showToast('error', 'Level was changed meanwhile. List refreshed.');
        void refetch();
        return;
      }

      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setModalError('You do not have permission to handle level proposals.');
        return;
      }

      setModalError(
        modalMode === 'approve'
          ? 'Unable to approve proposal right now. Please try again.'
          : 'Unable to reject proposal right now. Please try again.'
      );
      return;
    } finally {
      submittingRef.current = false;
    }

    const name = selectedProposal.full_name || selectedProposal.phone || 'Provider';
    const actionLabel = modalMode === 'approve' ? 'approved' : 'rejected';

    setSelectedProposal(null);
    setTextInput('');
    showToast('success', `Proposal for ${name} has been ${actionLabel}.`);
  };

  const columns: ColumnDef<LevelProposal>[] = [
    {
      key: 'provider',
      header: 'Talent',
      render: (row) => {
        const fallbackAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(
          row.full_name || 'User'
        )}&background=38B449&color=fff`;

        return (
          <div className="flex items-center space-x-3 group">
            <img
              src={row.avatar_url || fallbackAvatar}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = fallbackAvatar;
              }}
              alt={row.full_name || 'Talent'}
              className="w-10 h-10 rounded-full object-cover shrink-0 ring-1 ring-slate-200 dark:ring-slate-700 group-hover:ring-2 group-hover:ring-[#38B449]/40 transition-all"
            />
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-slate-900 dark:text-white truncate text-sm group-hover:text-[#38B449] dark:group-hover:text-emerald-400 group-hover:underline transition-colors">
                {row.full_name || '—'}
              </span>
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                View profile
              </span>
            </div>
          </div>
        );
      },
    },
    {
      key: 'phone',
      header: 'Phone',
      className: 'font-mono text-slate-600 dark:text-slate-400',
      render: (row) => row.phone || '—',
    },
    {
      key: 'transition',
      header: 'Current → Proposed',
      render: (row) => (
        <div className="inline-flex items-center gap-2">
          <ProviderLevelBadge level={row.current_level} />
          <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <ProviderLevelBadge level={row.proposed_level} />
        </div>
      ),
    },
    {
      key: 'direction',
      header: 'Direction',
      render: (row) => <DirectionBadge direction={row.direction} />,
    },
    {
      key: 'completed_jobs',
      header: 'Jobs',
      render: (row) => (
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
          <Briefcase className="w-3.5 h-3.5 text-slate-400" />
          <span>{row.completed_jobs}</span>
        </span>
      ),
    },
    {
      key: 'rating',
      header: 'Rating',
      render: (row) =>
        row.avg_rating !== null && row.avg_rating !== undefined ? (
          <div className="inline-flex items-center gap-1.5 tabular-nums">
            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
            <span className="font-bold text-slate-900 dark:text-white">
              {row.avg_rating.toFixed(1)}
            </span>
            <span className="text-xs text-slate-400 dark:text-slate-500">
              ({row.review_count})
            </span>
          </div>
        ) : (
          <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
            — ({row.review_count})
          </span>
        ),
    },
    {
      key: 'created_at',
      header: 'Proposed on',
      className: 'text-slate-500 dark:text-slate-400 text-xs',
      render: (row) => formatDateTime(row.created_at),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div onClick={(e) => e.stopPropagation()} className="inline-flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => openModal(row, 'reject')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50/70 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-rose-700 dark:text-rose-300 text-xs font-semibold transition-all cursor-pointer active:scale-[0.98]"
          >
            <Ban className="w-3.5 h-3.5 shrink-0" />
            <span>Reject</span>
          </button>

          <button
            type="button"
            onClick={() => openModal(row, 'approve')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-gradient hover:opacity-95 text-white text-xs font-bold shadow-xs transition-all cursor-pointer active:scale-[0.98]"
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Approve</span>
          </button>
        </div>
      ),
    },
  ];

  const headerControl = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => navigate('/providers')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-700/70 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Providers</span>
        </button>

        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-800/40 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
          <Award className="w-3.5 h-3.5 shrink-0" />
          <span>Confirmed: 15+ jobs &amp; 4.6★</span>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200/70 dark:border-purple-800/40 text-[11px] font-semibold text-purple-700 dark:text-purple-300">
          <Crown className="w-3.5 h-3.5 shrink-0" />
          <span>Expert: 50+ jobs &amp; 4.8★</span>
        </div>
      </div>

      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
        {proposals.length} {proposals.length === 1 ? 'proposal' : 'proposals'} pending
      </span>
    </div>
  );

  const isRejectMode = modalMode === 'reject';

  return (
    <div className="space-y-6">
      <ToastAlert toast={toastMessage} onClose={() => setToastMessage(null)} />

      <DataTable<LevelProposal>
        data={proposals}
        columns={columns}
        keyExtractor={(row) => row.id}
        onRowClick={(row) => navigate(`/providers/${row.provider_id || row.id}`)}
        headerControl={headerControl}
        isLoading={isLoading}
        loadingMessage="Loading pending level proposals..."
        isError={isError}
        errorMessage={
          error instanceof ApiError && (error.status === 401 || error.status === 403)
            ? 'You do not have permission to view level proposals.'
            : 'Unable to load level proposals right now. Please try again.'
        }
        onRetry={() => void refetch()}
        emptyTitle="No proposals right now"
        emptyMessage="Approved Talents who meet level change rules will appear here automatically."
        emptyIcon={<TrendingUp className="w-7 h-7 text-slate-400 dark:text-slate-500" />}
      />

      {/* Approve / Reject Proposal Dialog */}
      <AnimatePresence>
        {selectedProposal && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={closeModal}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
              aria-hidden="true"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
            >
              <div className="px-6 py-4 bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                      isRejectMode
                        ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/50'
                        : 'bg-[#EAF7EC] dark:bg-emerald-950/40 text-[#38B449] dark:text-emerald-400 border-[#38B449]/20 dark:border-emerald-800/40'
                    }`}
                  >
                    {isRejectMode ? <Ban className="w-4.5 h-4.5" /> : <CheckCircle2 className="w-4.5 h-4.5" />}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {isRejectMode ? 'Reject Level Proposal' : 'Approve Level Proposal'}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {selectedProposal.full_name || selectedProposal.phone}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={isSubmitting}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors cursor-pointer disabled:opacity-50"
                  aria-label="Close modal"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60">
                  <div className="flex items-center gap-2">
                    <ProviderLevelBadge level={selectedProposal.current_level} size="md" />
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                    <ProviderLevelBadge level={selectedProposal.proposed_level} size="md" />
                  </div>

                  <div className="text-right text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                    <span className="font-bold">{selectedProposal.completed_jobs}</span> jobs ·{' '}
                    <span className="font-bold">
                      {selectedProposal.avg_rating !== null && selectedProposal.avg_rating !== undefined
                        ? `${selectedProposal.avg_rating.toFixed(1)} ★`
                        : 'No rating'}
                    </span>
                  </div>
                </div>

                {modalError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 flex items-start gap-2 text-rose-700 dark:text-rose-300 text-xs font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                    <span>{modalError}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="proposal-decision-input"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {isRejectMode ? (
                        <>
                          Rejection reason <span className="text-rose-500">*</span>
                        </>
                      ) : (
                        <>
                          Approval note <span className="text-slate-400 font-normal">(optional)</span>
                        </>
                      )}
                    </label>
                    <span
                      className={`text-[11px] font-medium tabular-nums ${
                        textLength > 500 || (textLength > 0 && textLength < 3)
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {textLength} / 500
                    </span>
                  </div>
                  <textarea
                    id="proposal-decision-input"
                    rows={3}
                    maxLength={520}
                    disabled={isSubmitting}
                    value={textInput}
                    onChange={(e) => {
                      setTextInput(e.target.value);
                      if (modalError) setModalError(null);
                    }}
                    placeholder={
                      isRejectMode
                        ? 'e.g. Recent complaint, wait for more jobs'
                        : 'Optional note (e.g. Checked by AWO, 3–500 chars if provided)'
                    }
                    className={`w-full px-3.5 py-2.5 text-sm rounded-xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 transition-all resize-none ${
                      isRejectMode
                        ? 'border-slate-200 dark:border-slate-700 focus:ring-rose-500/20 focus:border-rose-500'
                        : 'border-slate-200 dark:border-slate-700 focus:ring-[#38B449]/25 focus:border-[#38B449]'
                    }`}
                  />
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">
                    {isRejectMode
                      ? 'Required (3–500 characters). The Talent stays at their current level and is re-proposed after 5 more completed jobs.'
                      : 'Optional (3–500 characters if entered). Applies the level, records history, and sends a push notification.'}
                  </p>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={closeModal}
                    className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/70 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!isInputValid || isSubmitting}
                    className={`px-5 py-2 text-xs font-bold text-white rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      isRejectMode
                        ? 'bg-rose-600 hover:bg-rose-700'
                        : 'bg-brand-gradient hover:opacity-95'
                    }`}
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isRejectMode ? (
                      <Ban className="w-3.5 h-3.5" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    <span>{isRejectMode ? 'Reject Proposal' : 'Approve Proposal'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
