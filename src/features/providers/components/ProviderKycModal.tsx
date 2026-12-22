import React, { useState, useEffect } from 'react';
import {
  X,
  FileCheck,
  FileText,
  Eye,
  MapPin,
  CheckCircle2,
  Ban,
  Loader2,
  AlertCircle,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Globe,
  Camera,
  RefreshCw,
  Info,
  Clock,
  UserX,
  Award,
  Crown,
} from 'lucide-react';
import type { Provider, KycRejectionReasonCode, ProviderLevel } from '../providers.types';
import { KYC_REJECTION_REASONS, PROVIDER_LEVEL_OPTIONS } from '../providers.types';
import {
  useProviderKycQuery,
  useProviderDetailsQuery,
  useApproveKycMutation,
  useRejectKycMutation,
  useResubmitKycMutation,
  useResetKycAttemptsMutation,
} from '../hooks/useProviders';
import { ProviderKycStatusBadge } from './ProviderStatus';
import { ClassificationFields } from './ClassificationFields';
import { formatDateTime } from '../../../utils/formatters';
import { ApiError, getApiErrorCode } from '../../../api/apiUtils';
import { useTranslation } from '../../../i18n';

interface ProviderKycModalProps {
  isOpen: boolean;
  provider: Provider | null;
  onClose: () => void;
  onSuccess?: (message: string) => void;
}

/**
 * Modal for reviewing a provider's Didit KYC session and address proof documents.
 * Renders warnings, biometric scores, ID metadata, temporary signed document images,
 * and state-specific admin actions (`approve`, `reject` with reason code, `resubmit`, `reset-attempts`).
 */
export const ProviderKycModal: React.FC<ProviderKycModalProps> = ({
  isOpen,
  provider,
  onClose,
  onSuccess,
}) => {
  const { t } = useTranslation();
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [startingLevel, setStartingLevel] = useState<ProviderLevel>('verified');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [yearsInput, setYearsInput] = useState('');

  // Rejection sub-form state
  const [isRejectOpen, setIsRejectOpen] = useState(false);
  const [rejectReasonCode, setRejectReasonCode] = useState<KycRejectionReasonCode>('selfie_mismatch');
  const [rejectNote, setRejectNote] = useState('');

  // Reset confirmation state
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);

  // Queries and mutations
  const {
    data: kycData,
    isLoading: isKycLoading,
    isError: isKycError,
    refetch: refetchKyc,
    isFetching: isKycFetching,
  } = useProviderKycQuery(isOpen && provider?.id ? provider.id : '');
  const { data: detailProvider } = useProviderDetailsQuery(
    isOpen && provider?.id ? provider.id : ''
  );

  const approveMutation = useApproveKycMutation();
  const rejectMutation = useRejectKycMutation();
  const resubmitMutation = useResubmitKycMutation();
  const resetAttemptsMutation = useResetKycAttemptsMutation();

  const isPendingAction =
    approveMutation.isPending ||
    rejectMutation.isPending ||
    resubmitMutation.isPending ||
    resetAttemptsMutation.isPending;

  // Reset state on modal open/provider change
  useEffect(() => {
    if (isOpen) {
      setErrorMessage(null);
      setPreviewImageUrl(null);
      setStartingLevel('verified');
      setSelectedCategoryId('');
      setYearsInput('');
      setIsRejectOpen(false);
      setIsResetConfirmOpen(false);
      setRejectReasonCode('selfie_mismatch');
      setRejectNote('');
    }
  }, [isOpen, provider?.id]);

  // Lock body scroll
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !previewImageUrl && !isPendingAction) {
        if (isRejectOpen) {
          setIsRejectOpen(false);
        } else if (isResetConfirmOpen) {
          setIsResetConfirmOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, previewImageUrl, isPendingAction, isRejectOpen, isResetConfirmOpen, onClose]);

  if (!isOpen || !provider) return null;

  const resolvedProvider = detailProvider ?? provider;
  const profile = resolvedProvider.provider;
  const addressProofUrl = profile?.address_proof_url;
  const providerDisplayName = resolvedProvider.full_name || resolvedProvider.phone || 'provider';

  // Current effective KYC status (prefer live KYC query, fallback to profile/provider)
  const currentKycStatus = (
    kycData?.kyc_status ||
    profile?.kyc_status ||
    resolvedProvider.kyc_status ||
    'pending'
  )
    .trim()
    .toLowerCase();

  const attemptsUsed = kycData?.attempts_used ?? profile?.kyc_attempts ?? 0;
  const maxAttempts = kycData?.max_attempts ?? 3;
  const latestSession = kycData?.latest_session;
  const decision = kycData?.decision;

  const selectedReasonObj =
    KYC_REJECTION_REASONS.find((r) => r.code === rejectReasonCode) || KYC_REJECTION_REASONS[0];

  const declaredCategoryIds =
    profile?.category_ids ?? provider.provider?.category_ids ?? [];
  const trimmedYears = yearsInput.trim();
  const parsedYears = trimmedYears === '' ? undefined : Number(trimmedYears);
  const isYearsValid =
    parsedYears === undefined ||
    (Number.isInteger(parsedYears) && parsedYears >= 0 && parsedYears <= 60);

  // Actions
  const handleApprove = async () => {
    if (!isYearsValid) {
      setErrorMessage(t('providers.kyc.errors.yearsWholeRange'));
      return;
    }

    setErrorMessage(null);
    try {
      await approveMutation.mutateAsync({
        id: provider.id,
        level: startingLevel,
        ...(selectedCategoryId ? { category_id: selectedCategoryId } : {}),
        ...(parsedYears !== undefined ? { years_in_trade: parsedYears } : {}),
      });
      onClose();
      onSuccess?.(
        t('providers.kyc.toasts.approved', { name: provider.full_name || provider.phone })
      );
    } catch (err: unknown) {
      console.error('Failed to approve KYC:', err);
      const code = getApiErrorCode(err);
      if (code === 'kyc_already_approved') {
        setErrorMessage(t('providers.kyc.errors.alreadyApproved'));
        refetchKyc();
        return;
      }
      if (code === 'kyc_not_verified') {
        setErrorMessage(t('providers.kyc.errors.notVerified'));
        return;
      }
      if (code === 'category_not_found') {
        setErrorMessage(t('providers.kyc.errors.categoryNotFound'));
        return;
      }
      if (code === 'validation_error') {
        setErrorMessage(t('providers.kyc.errors.validation'));
        return;
      }
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setErrorMessage(t('providers.kyc.errors.permissionDenied'));
        return;
      }
      if (err instanceof ApiError && err.status === 404) {
        setErrorMessage(t('providers.kyc.errors.notFound'));
        return;
      }
      setErrorMessage(t('providers.kyc.errors.approveFailed'));
    }
  };

  const handleConfirmReject = async () => {
    setErrorMessage(null);
    try {
      await rejectMutation.mutateAsync({
        id: provider.id,
        payload: {
          reason_code: rejectReasonCode,
          note: rejectNote.trim() ? rejectNote.trim().slice(0, 500) : undefined,
        },
      });
      setIsRejectOpen(false);
      onClose();
      onSuccess?.(
        t('providers.kyc.toasts.rejected', { name: provider.full_name || provider.phone })
      );
    } catch (err: unknown) {
      console.error('Failed to reject KYC:', err);
      setErrorMessage(t('providers.kyc.errors.rejectFailed'));
    }
  };

  const handleResubmit = async () => {
    setErrorMessage(null);
    try {
      await resubmitMutation.mutateAsync(provider.id);
      onSuccess?.(
        t('providers.kyc.toasts.resubmitted', { name: provider.full_name || provider.phone })
      );
      refetchKyc();
    } catch (err: unknown) {
      console.error('Failed to request KYC resubmission:', err);
      setErrorMessage(t('providers.kyc.errors.resubmitFailed'));
    }
  };

  const handleResetAttempts = async () => {
    setErrorMessage(null);
    try {
      await resetAttemptsMutation.mutateAsync(provider.id);
      setIsResetConfirmOpen(false);
      onSuccess?.(
        t('providers.kyc.toasts.reset', { max: maxAttempts, name: providerDisplayName })
      );
      refetchKyc();
    } catch (err: unknown) {
      console.error('Failed to reset KYC attempts:', err);
      setErrorMessage(t('providers.kyc.errors.resetFailed'));
    }
  };

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-4 sm:p-6 overflow-hidden animate-in fade-in duration-200">
      {/* Backdrop Overlay */}
      <div
        onClick={!isPendingAction ? onClose : undefined}
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
        aria-hidden="true"
      />

      {/* Modal Dialog Card */}
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden z-10 flex flex-col transform transition-all">
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-4 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex items-start sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-start sm:items-center space-x-3 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-xl bg-[#EAF7EC] dark:bg-emerald-950/40 text-[#38B449] dark:text-emerald-400 flex items-center justify-center shrink-0 border border-[#38B449]/20 dark:border-emerald-800/40">
              <FileCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight truncate">
                  {resolvedProvider.full_name || t('providers.details.providerFallback')}
                </h2>
                <ProviderKycStatusBadge kycStatus={currentKycStatus} />
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-200/70 dark:bg-slate-800 px-2 py-0.5 rounded-full whitespace-nowrap">
                  {t('providers.kyc.attemptsBadge', { used: attemptsUsed, max: maxAttempts })}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate mt-0.5">
                {resolvedProvider.phone} • {resolvedProvider.email || t('providers.kyc.noEmail')}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-1.5">
            <button
              type="button"
              disabled={isKycFetching}
              onClick={() => refetchKyc()}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              title={t('providers.kyc.refreshTitle')}
            >
              <RefreshCw className={`w-4 h-4 ${isKycFetching ? 'animate-spin text-[#38B449]' : ''}`} />
            </button>
            <button
              type="button"
              disabled={isPendingAction}
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors cursor-pointer disabled:opacity-40"
              title={t('providers.kyc.closeTitle')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Error Callout */}
        {errorMessage && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 text-rose-800 dark:text-rose-400 text-xs flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-rose-500 hover:text-rose-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Scrollable Body Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-700 dark:text-slate-300">
          {isKycLoading ? (
            <div className="py-16 flex flex-col items-center justify-center space-y-3">
              <Loader2 className="w-7 h-7 animate-spin text-[#38B449]" />
              <p className="text-xs font-medium text-slate-500">{t('providers.kyc.loading')}</p>
            </div>
          ) : isKycError && !kycData ? (
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs space-y-2">
              <p className="font-semibold">{t('providers.kyc.loadError')}</p>
            </div>
          ) : (
            <>
              {/* Previous Decision Banner (if already decided) */}
              {decision && (
                <div
                  className={`p-4 rounded-xl border flex items-start gap-3 ${
                    decision.action === 'approved'
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-300'
                      : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-300'
                  }`}
                >
                  {decision.action === 'approved' ? (
                    <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <UserX className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold capitalize text-sm">
                        {t('providers.kyc.decisionLabel', { action: decision.action })}
                      </span>
                      {decision.at && (
                        <span className="text-[11px] opacity-80">
                          • {formatDateTime(decision.at)}
                        </span>
                      )}
                    </div>
                    {decision.by?.name && (
                      <p className="text-[11px] opacity-90">
                        {t('providers.kyc.decidedBy')}
                        <strong>{decision.by.name}</strong>
                      </p>
                    )}
                    {decision.rejection && (
                      <div className="mt-1 pt-1 border-t border-rose-200/60 dark:border-rose-800/60 text-[11px] space-y-0.5">
                        <p>
                          <strong>{t('providers.kyc.reasonLabel')}</strong> {decision.rejection.message} ({decision.rejection.code})
                        </p>
                        {decision.rejection.note && (
                          <p className="italic">
                            <strong>{t('providers.kyc.adminNoteLabel')}</strong> {decision.rejection.note}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* No Session State */}
              {!latestSession && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 flex items-center gap-3">
                  <Info className="w-5 h-5 text-slate-400 shrink-0" />
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                      {t('providers.kyc.notStartedTitle')}
                    </p>
                    <p className="text-[11px]">{t('providers.kyc.notStartedDesc')}</p>
                  </div>
                </div>
              )}

              {/* Warnings Section */}
              {latestSession?.warnings && latestSession.warnings.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-amber-500" />
                    <span>
                      {t('providers.kyc.warningsTitle', {
                        count: latestSession.warnings.length,
                      })}
                    </span>
                  </h3>
                  <div className="space-y-2">
                    {latestSession.warnings.map((warn, i) => {
                      const sev = (warn.severity || 'warning').toLowerCase();
                      const isError = sev === 'error';
                      const isWarning = sev === 'warning';

                      return (
                        <div
                          key={i}
                          className={`p-3 rounded-xl border flex items-start gap-2.5 ${
                            isError
                              ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                              : isWarning
                              ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                              : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-300'
                          }`}
                        >
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase shrink-0 mt-0.5 ${
                              isError
                                ? 'bg-rose-200/80 text-rose-900'
                                : isWarning
                                ? 'bg-amber-200/80 text-amber-900'
                                : 'bg-slate-200 text-slate-800'
                            }`}
                          >
                            {warn.severity}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-xs">{warn.short_description}</p>
                            <p className="text-[11px] opacity-90 mt-0.5 leading-relaxed">
                              {warn.long_description}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Scores & Verification Metrics */}
              {latestSession?.scores && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium block">
                        {t('providers.kyc.faceMatchScore')}
                      </span>
                      <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                        {latestSession.scores.face_match != null ? `${latestSession.scores.face_match}/100` : '—'}
                      </span>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold text-xs text-slate-600 dark:text-slate-300">
                      👤
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium block">
                        {t('providers.kyc.livenessScore')}
                      </span>
                      <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                        {latestSession.scores.liveness != null ? `${latestSession.scores.liveness}/100` : '—'}
                      </span>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold text-xs text-slate-600 dark:text-slate-300">
                      ✨
                    </div>
                  </div>
                </div>
              )}

              {/* ID Document Details & Name Match */}
              {latestSession?.id_document && (
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-[#38B449]" />
                      <span>{t('providers.kyc.idDocInfo')}</span>
                    </h3>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {latestSession.id_document.document_type || t('providers.kyc.identityCardFallback')}
                    </span>
                  </div>

                  {/* Name Match Warning */}
                  {latestSession.id_document.name_matches_profile === false && (
                    <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">⚠️ {t('providers.kyc.nameMismatchTitle')}</p>
                        <p className="text-[11px] mt-0.5">
                          {t('providers.kyc.profileNameLabel')}{' '}
                          <strong>{resolvedProvider.full_name || '—'}</strong> |{' '}
                          {t('providers.kyc.idDocNameLabel')}{' '}
                          <strong>{latestSession.id_document.full_name || '—'}</strong>
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium block">
                        {t('providers.kyc.fullNameOnId')}
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {latestSession.id_document.full_name || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium block">
                        {t('providers.kyc.dateOfBirth')}
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {latestSession.id_document.date_of_birth || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium block">
                        {t('providers.kyc.documentNumber')}
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white font-mono">
                        {latestSession.id_document.document_number || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium block">
                        {t('providers.kyc.nationality')}
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {latestSession.id_document.nationality || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium block">
                        {t('providers.kyc.issuingCountry')}
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {latestSession.id_document.issuing_country || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium block">
                        {t('providers.kyc.expirationDate')}
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {latestSession.id_document.expiration_date || '—'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* IP & Device Intelligence */}
              {latestSession?.ip && (
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center space-x-2">
                    <Globe className="w-4 h-4 text-slate-400" />
                    <span>
                      {t('providers.kyc.countryPlatform', {
                        country: latestSession.ip.country || t('providers.kyc.unknown'),
                        platform: latestSession.ip.platform || t('providers.kyc.unknown'),
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {latestSession.ip.is_vpn_or_tor && (
                      <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 font-bold text-[10px]">
                        {t('providers.kyc.vpnTorDetected')}
                      </span>
                    )}
                    {latestSession.ip.is_data_center && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 font-bold text-[10px]">
                        {t('providers.kyc.dataCenterIp')}
                      </span>
                    )}
                    {!latestSession.ip.is_vpn_or_tor && !latestSession.ip.is_data_center && (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-bold text-[10px]">
                        {t('providers.kyc.cleanConnection')}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Verification Images (Didit & Address Proof) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-[#38B449]" />
                    <span>{t('providers.kyc.imagesTitle')}</span>
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    {t('providers.kyc.signedUrlsHint')}
                  </span>
                </div>

                {latestSession?.images_available === false && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs">
                    {t('providers.kyc.imagesUnavailable')}
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {/* ID Front */}
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      {t('providers.kyc.idFront')}
                    </span>
                    {latestSession?.images?.id_front ? (
                      <div
                        onClick={() => setPreviewImageUrl(latestSession.images!.id_front!)}
                        className="h-28 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 cursor-pointer group relative"
                      >
                        <img
                          src={latestSession.images.id_front}
                          alt={t('providers.kyc.idFront')}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                          <Eye className="w-5 h-5" />
                        </div>
                      </div>
                    ) : (
                      <div className="h-28 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-400 text-[11px]">
                        {t('providers.kyc.noIdFront')}
                      </div>
                    )}
                  </div>

                  {/* ID Back */}
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      {t('providers.kyc.idBack')}
                    </span>
                    {latestSession?.images?.id_back ? (
                      <div
                        onClick={() => setPreviewImageUrl(latestSession.images!.id_back!)}
                        className="h-28 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 cursor-pointer group relative"
                      >
                        <img
                          src={latestSession.images.id_back}
                          alt={t('providers.kyc.idBack')}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                          <Eye className="w-5 h-5" />
                        </div>
                      </div>
                    ) : (
                      <div className="h-28 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-400 text-[11px]">
                        {t('providers.kyc.noIdBack')}
                      </div>
                    )}
                  </div>

                  {/* ID Portrait */}
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      {t('providers.kyc.idPortrait')}
                    </span>
                    {latestSession?.images?.id_portrait ? (
                      <div
                        onClick={() => setPreviewImageUrl(latestSession.images!.id_portrait!)}
                        className="h-28 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 cursor-pointer group relative"
                      >
                        <img
                          src={latestSession.images.id_portrait}
                          alt={t('providers.kyc.idPortrait')}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                          <Eye className="w-5 h-5" />
                        </div>
                      </div>
                    ) : (
                      <div className="h-28 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-400 text-[11px]">
                        {t('providers.kyc.noPortrait')}
                      </div>
                    )}
                  </div>

                  {/* Selfie */}
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      {t('providers.kyc.liveSelfie')}
                    </span>
                    {latestSession?.images?.selfie ? (
                      <div
                        onClick={() => setPreviewImageUrl(latestSession.images!.selfie!)}
                        className="h-28 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 cursor-pointer group relative"
                      >
                        <img
                          src={latestSession.images.selfie}
                          alt={t('providers.kyc.liveSelfie')}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                          <Eye className="w-5 h-5" />
                        </div>
                      </div>
                    ) : (
                      <div className="h-28 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-400 text-[11px]">
                        {t('providers.kyc.noSelfie')}
                      </div>
                    )}
                  </div>
                </div>

                {/* Proof of Address Section */}
                <div className="pt-2">
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <MapPin className="w-4 h-4 text-[#38B449]" />
                        <span className="font-bold text-slate-900 dark:text-white text-xs">
                          {t('providers.kyc.proofOfAddress')}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-[#38B449] border border-[#38B449]/20">
                        {t('providers.kyc.adminReviewRequired')}
                      </span>
                    </div>

                    {addressProofUrl ? (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] text-slate-500 truncate min-w-0 flex-1">
                          {addressProofUrl}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPreviewImageUrl(addressProofUrl)}
                          className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer shrink-0"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{t('providers.kyc.viewProofOfAddress')}</span>
                        </button>
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-400 italic">
                        {t('providers.kyc.noProofOfAddress')}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Starting Talent Level Picker (shown only when approval is available) */}
              {(currentKycStatus === 'in_review' || currentKycStatus === 'pending_admin_approval') && (
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {t('providers.kyc.startingLevelTitle')}
                    </h4>
                    <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                      {t('providers.kyc.assignedOnApproval')}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5">
                    {PROVIDER_LEVEL_OPTIONS.map((opt) => {
                      const isSelected = startingLevel === opt.value;
                      const LevelIcon =
                        opt.value === 'verified'
                          ? ShieldCheck
                          : opt.value === 'confirmed'
                            ? Award
                            : Crown;
                      const showExperienceHint = opt.value === 'confirmed' || opt.value === 'expert';

                      return (
                        <label
                          key={opt.value}
                          className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-[#38B449] ring-2 ring-[#38B449]/15'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <input
                            type="radio"
                            name="kyc_starting_level"
                            value={opt.value}
                            checked={isSelected}
                            disabled={isPendingAction}
                            onChange={() => setStartingLevel(opt.value)}
                            className="mt-1 accent-[#38B449] cursor-pointer"
                          />
                          <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0 mt-0.5">
                            <LevelIcon className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-bold text-slate-900 dark:text-white">
                                {t(`providers.levels.${opt.value}`)}
                              </span>
                              {opt.value === 'verified' && (
                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                  {t('providers.kyc.defaultBadge')}
                                </span>
                              )}
                              {showExperienceHint && (
                                <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/40 px-2 py-0.5 rounded-md">
                                  {t('providers.kyc.docsCheckedHint')}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                              {t(`providers.levelDescriptions.${opt.value}`)}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>

                  {/* Trade Picker & Years in Trade */}
                  <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800">
                    <ClassificationFields
                      idPrefix="kyc-approve-classification"
                      declaredCategoryIds={declaredCategoryIds}
                      selectedCategoryId={selectedCategoryId}
                      onCategoryChange={(val) => {
                        setSelectedCategoryId(val);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      yearsInput={yearsInput}
                      onYearsChange={(val) => {
                        setYearsInput(val);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      disabled={isPendingAction}
                      optional={true}
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal Footer Actions: Configured strictly per user decision table */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs font-semibold text-slate-500">
            {currentKycStatus === 'approved' && (
              <span className="text-emerald-600 flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" />
                {t('providers.kyc.approvedStatusLine')}
              </span>
            )}
            {(currentKycStatus === 'pending' || currentKycStatus === 'in_progress') && (
              <span className="text-slate-500 flex items-center gap-1">
                <Clock className="w-4 h-4" />
                {t('providers.kyc.waitingStatusLine')}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 ml-auto">
            {/* Case: rejected -> Show Reset attempts */}
            {currentKycStatus === 'rejected' && (
              <button
                type="button"
                disabled={isPendingAction}
                onClick={() => setIsResetConfirmOpen(true)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl transition-colors flex items-center space-x-1.5 cursor-pointer shadow-xs"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{t('providers.kyc.resetAttempts')}</span>
              </button>
            )}

            {/* Case: declined -> Show Ask to redo (if attempts left), Reject, Reset attempts */}
            {currentKycStatus === 'declined' && (
              <>
                <button
                  type="button"
                  disabled={isPendingAction}
                  onClick={() => setIsResetConfirmOpen(true)}
                  className="px-3.5 py-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-xs rounded-xl transition-colors flex items-center space-x-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t('providers.kyc.resetAttempts')}</span>
                </button>

                {attemptsUsed < maxAttempts && (
                  <button
                    type="button"
                    disabled={isPendingAction}
                    onClick={handleResubmit}
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl transition-colors flex items-center space-x-1.5 cursor-pointer shadow-xs"
                  >
                    {resubmitMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <RefreshCw className="w-4 h-4" />
                    )}
                    <span>{t('providers.kyc.askToRedo')}</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={isPendingAction}
                  onClick={() => setIsRejectOpen(true)}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl transition-colors flex items-center space-x-1.5 cursor-pointer shadow-xs"
                >
                  <Ban className="w-4 h-4" />
                  <span>{t('providers.kyc.reject')}</span>
                </button>
              </>
            )}

            {/* Case: in_review -> Show Approve, Ask to redo, Reject */}
            {currentKycStatus === 'in_review' && (
              <>
                <button
                  type="button"
                  disabled={isPendingAction}
                  onClick={() => setIsRejectOpen(true)}
                  className="px-4 py-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 font-bold text-xs rounded-xl border border-rose-200 dark:border-rose-800 transition-colors flex items-center space-x-1.5 cursor-pointer"
                >
                  <Ban className="w-4 h-4 text-rose-600" />
                  <span>{t('providers.kyc.reject')}</span>
                </button>

                <button
                  type="button"
                  disabled={isPendingAction}
                  onClick={handleResubmit}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl transition-colors flex items-center space-x-1.5 cursor-pointer shadow-xs"
                >
                  {resubmitMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4" />
                  )}
                  <span>{t('providers.kyc.askToRedo')}</span>
                </button>

                <button
                  type="button"
                  disabled={isPendingAction || !isYearsValid}
                  onClick={handleApprove}
                  className="px-5 py-2 bg-brand-gradient hover:opacity-95 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center space-x-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {approveMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  <span>{t('providers.kyc.approveKyc')}</span>
                </button>
              </>
            )}

            {/* Case: pending_admin_approval -> Show Approve, Reject */}
            {currentKycStatus === 'pending_admin_approval' && (
              <>
                <button
                  type="button"
                  disabled={isPendingAction}
                  onClick={() => setIsRejectOpen(true)}
                  className="px-4 py-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 font-bold text-xs rounded-xl border border-rose-200 dark:border-rose-800 transition-colors flex items-center space-x-1.5 cursor-pointer"
                >
                  <Ban className="w-4 h-4 text-rose-600" />
                  <span>{t('providers.kyc.reject')}</span>
                </button>

                <button
                  type="button"
                  disabled={isPendingAction || !isYearsValid}
                  onClick={handleApprove}
                  className="px-5 py-2 bg-brand-gradient hover:opacity-95 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center space-x-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {approveMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  <span>{t('providers.kyc.approveKyc')}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Reject Modal Dialog */}
      {isRejectOpen && (
        <div className="fixed inset-0 z-70 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative max-w-lg w-full bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Ban className="w-4 h-4 text-rose-600" />
                <span>{t('providers.kyc.rejectDialogTitle')}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsRejectOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('providers.kyc.rejectionReasonLabel')} <span className="text-rose-500">*</span>
                </label>
                <select
                  value={rejectReasonCode}
                  onChange={(e) => setRejectReasonCode(e.target.value as KycRejectionReasonCode)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                >
                  {KYC_REJECTION_REASONS.map((r) => (
                    <option key={r.code} value={r.code}>
                      {t(`providers.kyc.reasons.${r.code}.label`)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Message preview */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">
                  {t('providers.kyc.messageProviderSees')}
                </span>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  "{t(`providers.kyc.reasons.${selectedReasonObj.code}.userMessage`)}"
                </p>
              </div>

              {/* Admin Note */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('providers.kyc.internalNoteLabel')}{' '}
                  <span className="font-normal text-slate-400">
                    {t('providers.kyc.internalNoteOptional')}
                  </span>
                </label>
                <textarea
                  value={rejectNote}
                  maxLength={500}
                  rows={3}
                  onChange={(e) => setRejectNote(e.target.value)}
                  placeholder={t('providers.kyc.internalNotePlaceholder')}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500 text-xs"
                />
                <span className="text-[10px] text-slate-400 text-right block mt-0.5">
                  {rejectNote.length}/500
                </span>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsRejectOpen(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-semibold text-xs transition-colors cursor-pointer"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                disabled={rejectMutation.isPending}
                onClick={handleConfirmReject}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {rejectMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{t('providers.kyc.confirmRejection')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Confirmation Dialog */}
      {isResetConfirmOpen && (
        <div className="fixed inset-0 z-70 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative max-w-md w-full bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-3 text-slate-900 dark:text-white">
              <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold">{t('providers.kyc.resetDialogTitle')}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('providers.kyc.resetDialogDesc')}
                </p>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsResetConfirmOpen(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-semibold text-xs transition-colors cursor-pointer"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                disabled={resetAttemptsMutation.isPending}
                onClick={handleResetAttempts}
                className="px-4 py-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100 font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {resetAttemptsMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{t('providers.kyc.confirmReset')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Image Preview Modal */}
      {previewImageUrl && (
        <div className="fixed inset-0 z-80 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-in fade-in duration-150">
          <div className="relative max-w-4xl w-full max-h-[90vh] flex flex-col items-center gap-3">
            <div className="w-full flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewImageUrl(null)}
                className="text-white hover:text-slate-300 p-2 rounded-full bg-slate-800/80 hover:bg-slate-700 transition-colors cursor-pointer"
                title={t('providers.kyc.closePreview')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={previewImageUrl}
              alt={t('providers.kyc.docPreviewAlt')}
              className="max-w-full max-h-[80vh] rounded-2xl object-contain shadow-2xl border border-slate-700 bg-slate-900"
            />
          </div>
        </div>
      )}
    </div>
  );
};
