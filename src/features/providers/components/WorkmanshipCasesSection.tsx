import React, { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  Ban,
  Calendar,
  CheckCircle2,
  Loader2,
  Plus,
  ShieldAlert,
  User as UserIcon,
  X,
} from 'lucide-react';
import { bookingApi } from '../../../api/bookingApi';
import { ApiError, getApiErrorCode } from '../../../api/apiUtils';
import type { Booking } from '../../bookings/bookings.types';
import { StatusBadge } from '../../../components/StatusBadge';
import { ToastAlert, type ToastMessage } from '../../../components/ToastAlert';
import { formatDateTime } from '../../../utils/formatters';
import { useTranslation } from '../../../i18n';
import {
  useCancelWorkmanshipCaseMutation,
  useRecordWorkmanshipCaseMutation,
  useWorkmanshipCasesQuery,
} from '../hooks/useProviders';
import type { WorkmanshipCase } from '../providers.types';

interface WorkmanshipCasesSectionProps {
  providerId: string;
  kycApproved: boolean;
}

type CaseModalState =
  | { type: 'add' }
  | { type: 'cancel'; caseItem: WorkmanshipCase }
  | null;

function formatBookingOptionLabel(
  booking: Booking,
  serviceFallback: string,
  customerFallback: string,
  lang: string
): string {
  const code = booking.booking_code || booking.reference_number || booking.id.slice(0, 8);
  const serviceLabel =
    booking.service_name ||
    booking.category_name ||
    (typeof booking.service === 'string' ? booking.service : booking.service?.name || booking.service?.title) ||
    serviceFallback;
  const customerName = booking.customer?.full_name || booking.customer?.name || customerFallback;
  const dateSource = booking.completed_at || booking.scheduled_date || booking.scheduled_at || booking.created_at;
  const datePart = dateSource
    ? new Date(dateSource).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US')
    : '';

  return [code, serviceLabel, customerName, datePart].filter(Boolean).join(' · ');
}

/**
 * Displays a Talent's poor-workmanship cases (`counted_cases / demotion_threshold`),
 * including cancelled cases greyed out, and provides modals to record or cancel cases.
 */
export const WorkmanshipCasesSection: React.FC<WorkmanshipCasesSectionProps> = ({
  providerId,
  kycApproved,
}) => {
  const { t, lang } = useTranslation();
  const { data, isLoading, isError, error, refetch } = useWorkmanshipCasesQuery(providerId);
  const recordMutation = useRecordWorkmanshipCaseMutation();
  const cancelMutation = useCancelWorkmanshipCaseMutation();

  const [modalState, setModalState] = useState<CaseModalState>(null);
  const [selectedBookingId, setSelectedBookingId] = useState('');
  const [reasonInput, setReasonInput] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<ToastMessage | null>(null);
  const submittingRef = useRef(false);

  const isAddOpen = modalState?.type === 'add';
  const {
    data: completedBookingsData,
    isLoading: isLoadingBookings,
    isError: isBookingsError,
    refetch: refetchBookings,
  } = useQuery({
    queryKey: ['bookings', 'completed-for-provider', providerId],
    queryFn: () =>
      bookingApi.getBookings(
        1,
        50,
        'COMPLETED',
        undefined,
        undefined,
        undefined,
        undefined,
        providerId
      ),
    enabled: Boolean(providerId) && isAddOpen,
    staleTime: 30 * 1000,
  });

  const completedBookings = completedBookingsData?.data ?? [];
  const upheldBookingIds = new Set(
    (data?.cases ?? [])
      .filter((c) => c.status === 'upheld')
      .map((c) => c.booking_id)
  );

  const isSubmitting = recordMutation.isPending || cancelMutation.isPending;

  useEffect(() => {
    if (!modalState) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        setModalState(null);
        setSelectedBookingId('');
        setReasonInput('');
        setModalError(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [modalState, isSubmitting]);

  const showToast = (type: ToastMessage['type'], text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  const openAddModal = () => {
    setSelectedBookingId('');
    setReasonInput('');
    setModalError(null);
    setModalState({ type: 'add' });
  };

  const openCancelModal = (caseItem: WorkmanshipCase) => {
    setSelectedBookingId('');
    setReasonInput('');
    setModalError(null);
    setModalState({ type: 'cancel', caseItem });
  };

  const closeModal = () => {
    if (isSubmitting) return;
    setModalState(null);
    setSelectedBookingId('');
    setReasonInput('');
    setModalError(null);
  };

  const trimmedReason = reasonInput.trim();
  const reasonLen = trimmedReason.length;
  const maxReasonLen = modalState?.type === 'add' ? 1000 : 500;
  const isReasonValid = reasonLen >= 3 && reasonLen <= maxReasonLen;
  const canSubmit =
    modalState?.type === 'add'
      ? Boolean(selectedBookingId) && isReasonValid && !isSubmitting
      : modalState?.type === 'cancel'
      ? isReasonValid && !isSubmitting
      : false;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalState || submittingRef.current) return;

    if (modalState.type === 'add') {
      if (!selectedBookingId) {
        setModalError(t('providers.workmanship.errors.chooseJobFirst'));
        return;
      }
      if (!isReasonValid) {
        setModalError(t('providers.workmanship.errors.addRange'));
        return;
      }

      setModalError(null);
      submittingRef.current = true;
      try {
        await recordMutation.mutateAsync({
          providerId,
          payload: {
            booking_id: selectedBookingId,
            reason: trimmedReason,
          },
        });
      } catch (err: unknown) {
        console.error('Failed to record poor-workmanship case:', err);
        const code = getApiErrorCode(err);

        if (code === 'booking_not_found') {
          setModalError(t('providers.workmanship.errors.bookingNotFound'));
        } else if (code === 'provider_not_approved') {
          setModalError(t('providers.workmanship.errors.providerNotApproved'));
        } else if (code === 'booking_not_for_provider') {
          setModalError(t('providers.workmanship.errors.bookingNotForProvider'));
        } else if (code === 'booking_not_completed') {
          setModalError(t('providers.workmanship.errors.bookingNotCompleted'));
        } else if (code === 'workmanship_case_exists') {
          setModalError(t('providers.workmanship.errors.caseExists'));
        } else if (code === 'validation_error') {
          setModalError(t('providers.workmanship.errors.addValidation'));
        } else if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          setModalError(t('providers.workmanship.permissionDeniedRecord'));
        } else {
          setModalError(t('providers.workmanship.errors.recordFailed'));
        }
        return;
      } finally {
        submittingRef.current = false;
      }

      setModalState(null);
      setSelectedBookingId('');
      setReasonInput('');
      showToast('success', t('providers.workmanship.toasts.recorded'));
      return;
    }

    if (modalState.type === 'cancel') {
      if (!isReasonValid) {
        setModalError(t('providers.workmanship.errors.cancelRange'));
        return;
      }

      setModalError(null);
      submittingRef.current = true;
      try {
        await cancelMutation.mutateAsync({
          providerId,
          caseId: modalState.caseItem.id,
          payload: { reason: trimmedReason },
        });
      } catch (err: unknown) {
        console.error('Failed to cancel poor-workmanship case:', err);
        const code = getApiErrorCode(err);

        if (code === 'workmanship_case_not_found') {
          setModalState(null);
          showToast('error', t('providers.workmanship.toasts.notFound'));
          void refetch();
        } else if (code === 'workmanship_case_not_upheld') {
          setModalState(null);
          showToast('info', t('providers.workmanship.toasts.alreadyCancelled'));
          void refetch();
        } else if (code === 'validation_error') {
          setModalError(t('providers.workmanship.errors.cancelValidation'));
        } else if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          setModalError(t('providers.workmanship.permissionDeniedCancel'));
        } else {
          setModalError(t('providers.workmanship.errors.cancelFailed'));
        }
        return;
      } finally {
        submittingRef.current = false;
      }

      setModalState(null);
      setReasonInput('');
      showToast('success', t('providers.workmanship.toasts.cancelled'));
    }
  };

  const countedCases = data?.counted_cases ?? 0;
  const threshold = data?.demotion_threshold ?? 2;
  const cases = data?.cases ?? [];
  const reachedLimit = threshold > 0 && countedCases >= threshold;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5">
      <ToastAlert toast={toastMessage} onClose={() => setToastMessage(null)} />

      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldAlert className="w-4.5 h-4.5 text-rose-500" />
              <span>{t('providers.workmanship.title')}</span>
            </h3>
            {data && (
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums border ${
                  reachedLimit
                    ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/60'
                    : countedCases > 0
                    ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {countedCases} / {threshold}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {data?.counted_since
              ? t('providers.workmanship.countedSince', {
                  date: formatDateTime(data.counted_since),
                })
              : t('providers.workmanship.defaultSubtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          disabled={!kycApproved}
          title={!kycApproved ? t('providers.workmanship.addDisabledTitle') : undefined}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50/80 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-rose-700 dark:text-rose-300 text-xs font-bold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" />
          <span>{t('providers.workmanship.addCase')}</span>
        </button>
      </div>

      {/* Section Body */}
      {isLoading ? (
        <div className="py-8 flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-slate-400">
          <Loader2 className="w-5 h-5 animate-spin text-[#38B449]" />
          <span className="text-xs font-medium">{t('providers.workmanship.loading')}</span>
        </div>
      ) : isError ? (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>
              {error instanceof ApiError && (error.status === 401 || error.status === 403)
                ? t('providers.workmanship.permissionDeniedView')
                : t('providers.workmanship.loadFailed')}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-700 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            {t('common.retry')}
          </button>
        </div>
      ) : cases.length === 0 ? (
        <div className="py-6 text-center rounded-xl bg-slate-50/70 dark:bg-slate-800/30 border border-dashed border-slate-200 dark:border-slate-700/70 space-y-1">
          <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto" />
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            {t('providers.workmanship.emptyTitle')}
          </p>
          <p className="text-[11px] text-slate-400 dark:text-slate-500">
            {t('providers.workmanship.emptyMessage')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {cases.map((item) => {
            const isCancelled = item.status === 'cancelled';

            return (
              <div
                key={item.id}
                className={`p-4 rounded-xl border transition-colors space-y-2.5 ${
                  isCancelled
                    ? 'border-slate-200/70 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-800/30 opacity-65'
                    : 'border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900/60'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge
                      label={
                        isCancelled
                          ? t('providers.workmanship.statusCancelled')
                          : t('providers.workmanship.statusUpheld')
                      }
                      variant={isCancelled ? 'neutral' : 'danger'}
                      shape="pill"
                      uppercase={false}
                    />
                    {!isCancelled && item.counted && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/50">
                        {t('providers.workmanship.countedBadge')}
                      </span>
                    )}
                    {!isCancelled && !item.counted && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                        {t('providers.workmanship.previousPeriodBadge')}
                      </span>
                    )}
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {item.category || t('providers.workmanship.serviceJobFallback')}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      <Calendar className="w-3 h-3" />
                      {item.job_date}
                    </span>
                  </div>

                  {!isCancelled && (
                    <button
                      type="button"
                      onClick={() => openCancelModal(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/70 text-[11px] font-semibold text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                    >
                      <Ban className="w-3 h-3" />
                      <span>{t('providers.workmanship.cancelCaseButton')}</span>
                    </button>
                  )}
                </div>

                <p
                  className={`text-xs leading-relaxed ${
                    isCancelled
                      ? 'text-slate-500 dark:text-slate-400 line-through'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {item.reason}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 dark:text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <UserIcon className="w-3 h-3" />
                    {t('providers.workmanship.recordedBy', {
                      name: item.recorded_by?.full_name || t('common.admin'),
                      date: formatDateTime(item.created_at),
                    })}
                  </span>
                  <span className="font-mono">
                    {t('providers.workmanship.bookingPrefix', {
                      id: item.booking_id.slice(0, 10),
                    })}
                  </span>
                </div>

                {isCancelled && (item.cancel_reason || item.cancelled_by) && (
                  <div className="px-3 py-2 rounded-lg bg-slate-100/80 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/60 text-[11px] text-slate-600 dark:text-slate-300">
                    {t('providers.workmanship.cancelledByLine', {
                      name: item.cancelled_by?.full_name || t('common.admin'),
                      datePart: item.cancelled_at
                        ? t('providers.workmanship.cancelledOn', {
                            date: formatDateTime(item.cancelled_at),
                          })
                        : '',
                      reasonPart: item.cancel_reason ? ` — "${item.cancel_reason}"` : '',
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Cancel Workmanship Case Modal */}
      <AnimatePresence>
        {modalState && (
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
              className="relative z-10 w-full max-w-lg my-auto max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800"
            >
              <div className="px-6 py-4 bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                      modalState.type === 'add'
                        ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/50'
                        : 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800/50'
                    }`}
                  >
                    {modalState.type === 'add' ? (
                      <ShieldAlert className="w-4.5 h-4.5" />
                    ) : (
                      <AlertTriangle className="w-4.5 h-4.5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {modalState.type === 'add'
                        ? t('providers.workmanship.addModalTitle')
                        : t('providers.workmanship.cancelModalTitle')}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {modalState.type === 'add'
                        ? t('providers.workmanship.addModalSubtitle')
                        : `${modalState.caseItem.category} · ${modalState.caseItem.job_date}`}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={isSubmitting}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors cursor-pointer disabled:opacity-50"
                  aria-label={t('providers.classification.closeModalAria')}
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                {modalError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 flex items-start gap-2 text-rose-700 dark:text-rose-300 text-xs font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                    <span>{modalError}</span>
                  </div>
                )}

                {modalState.type === 'add' ? (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="workmanship-booking-select"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {t('providers.workmanship.completedJobLabel')}{' '}
                      <span className="text-rose-500">*</span>
                    </label>
                    {isLoadingBookings ? (
                      <div className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#38B449]" />
                        <span>{t('providers.workmanship.loadingBookings')}</span>
                      </div>
                    ) : isBookingsError ? (
                      <div className="px-3.5 py-2.5 rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50/70 dark:bg-rose-950/20 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2">
                        <span>{t('providers.workmanship.bookingsLoadFailed')}</span>
                        <button
                          type="button"
                          onClick={() => void refetchBookings()}
                          className="underline font-semibold cursor-pointer"
                        >
                          {t('common.retry')}
                        </button>
                      </div>
                    ) : (
                      <select
                        id="workmanship-booking-select"
                        disabled={isSubmitting || completedBookings.length === 0}
                        value={selectedBookingId}
                        onChange={(e) => {
                          setSelectedBookingId(e.target.value);
                          if (modalError) setModalError(null);
                        }}
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 disabled:opacity-60"
                      >
                        <option value="">
                          {completedBookings.length === 0
                            ? t('providers.workmanship.noCompletedJobs')
                            : t('providers.workmanship.selectCompletedBooking')}
                        </option>
                        {completedBookings.map((booking) => {
                          const alreadyHasCase = upheldBookingIds.has(booking.id);
                          return (
                            <option
                              key={booking.id}
                              value={booking.id}
                              disabled={alreadyHasCase}
                            >
                              {formatBookingOptionLabel(
                                booking,
                                t('providers.workmanship.serviceJobFallback'),
                                t('providers.workmanship.customerFallback'),
                                lang
                              )}
                              {alreadyHasCase
                                ? t('providers.workmanship.alreadyHasCaseSuffix')
                                : ''}
                            </option>
                          );
                        })}
                      </select>
                    )}
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    <p className="font-semibold text-slate-800 dark:text-slate-100">
                      {t('providers.workmanship.originalReasonTitle')}
                    </p>
                    <p>{modalState.caseItem.reason}</p>
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="workmanship-reason-input"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {modalState.type === 'add'
                        ? t('providers.workmanship.complaintDetailsLabel')
                        : t('providers.workmanship.cancellationReasonLabel')}{' '}
                      <span className="text-rose-500">*</span>
                    </label>
                    <span
                      className={`text-[11px] font-medium tabular-nums ${
                        reasonLen > maxReasonLen || (reasonLen > 0 && reasonLen < 3)
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {reasonLen} / {maxReasonLen}
                    </span>
                  </div>
                  <textarea
                    id="workmanship-reason-input"
                    rows={3}
                    maxLength={maxReasonLen + 20}
                    disabled={isSubmitting}
                    value={reasonInput}
                    onChange={(e) => {
                      setReasonInput(e.target.value);
                      if (modalError) setModalError(null);
                    }}
                    placeholder={
                      modalState.type === 'add'
                        ? t('providers.workmanship.addPlaceholder')
                        : t('providers.workmanship.cancelPlaceholder')
                    }
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 resize-none"
                  />
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">
                    {modalState.type === 'add'
                      ? t('providers.workmanship.addHint', { threshold })
                      : t('providers.workmanship.cancelHint')}
                  </p>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={closeModal}
                    className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/70 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {t('common.close')}
                  </button>
                  <button
                    type="submit"
                    disabled={!canSubmit}
                    className={`px-5 py-2 text-xs font-bold text-white rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      modalState.type === 'add'
                        ? 'bg-rose-600 hover:bg-rose-700'
                        : 'bg-amber-600 hover:bg-amber-700'
                    }`}
                  >
                    {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>
                      {modalState.type === 'add'
                        ? t('providers.workmanship.recordButton')
                        : t('providers.workmanship.confirmCancelButton')}
                    </span>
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
