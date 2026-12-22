import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Award,
  Check,
  Crown,
  Loader2,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  PROVIDER_LEVEL_OPTIONS,
  getEffectiveProviderLevel,
  isLevelDemotion,
  isProviderKycApproved,
  type Provider,
  type ProviderLevel,
} from '../providers.types';
import { useChangeProviderLevelMutation } from '../hooks/useProviders';
import { ApiError, getApiErrorCode } from '../../../api/apiUtils';
import { useTranslation } from '../../../i18n';
import { ProviderLevelBadge } from './ProviderStatus';

export interface ChangeLevelModalProps {
  isOpen: boolean;
  provider: Provider | null;
  onClose: () => void;
  onSuccess?: (updatedProvider: Provider, message: string) => void;
  onConcurrentChange?: (message: string) => void;
}

const LEVEL_ICONS: Record<ProviderLevel, React.ComponentType<{ className?: string }>> = {
  verified: ShieldCheck,
  confirmed: Award,
  expert: Crown,
};

function getDefaultTargetLevel(currentLevel: ProviderLevel | null): ProviderLevel | '' {
  if (currentLevel === 'verified') return 'confirmed';
  if (currentLevel === 'confirmed') return 'expert';
  if (currentLevel === 'expert') return 'confirmed';
  return 'verified';
}

interface ChangeLevelModalContentProps {
  provider: Provider;
  onClose: () => void;
  onSuccess?: (updatedProvider: Provider, message: string) => void;
  onConcurrentChange?: (message: string) => void;
}

const ChangeLevelModalContent: React.FC<ChangeLevelModalContentProps> = ({
  provider,
  onClose,
  onSuccess,
  onConcurrentChange,
}) => {
  const { t } = useTranslation();
  const currentLevel = getEffectiveProviderLevel(provider);
  const kycApproved = isProviderKycApproved(provider);

  const [selectedLevel, setSelectedLevel] = useState<ProviderLevel | ''>(() =>
    getDefaultTargetLevel(currentLevel)
  );
  const [note, setNote] = useState('');
  const [confirmDemoteStep, setConfirmDemoteStep] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const changeLevelMutation = useChangeProviderLevelMutation();
  const isSubmitting = changeLevelMutation.isPending;
  const submittingRef = useRef(false);

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        if (confirmDemoteStep) {
          setConfirmDemoteStep(false);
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
  }, [isSubmitting, confirmDemoteStep, onClose]);

  const trimmedNote = note.trim();
  const noteLength = trimmedNote.length;
  const isNoteValid = noteLength >= 3 && noteLength <= 500;
  const demoting = selectedLevel ? isLevelDemotion(currentLevel, selectedLevel) : false;

  const canSubmit =
    kycApproved &&
    Boolean(selectedLevel) &&
    selectedLevel !== currentLevel &&
    isNoteValid &&
    !isSubmitting;

  const submitLevelChange = async () => {
    if (!selectedLevel || submittingRef.current) return;

    if (!kycApproved) {
      setErrorMessage(t('providers.changeLevel.errors.kycRequired'));
      return;
    }

    if (selectedLevel === currentLevel) {
      setErrorMessage(t('providers.changeLevel.errors.unchanged'));
      return;
    }

    if (!isNoteValid) {
      setErrorMessage(t('providers.changeLevel.errors.noteRange'));
      return;
    }

    setErrorMessage(null);
    submittingRef.current = true;

    let updatedProvider: Provider;
    try {
      updatedProvider = await changeLevelMutation.mutateAsync({
        id: provider.id,
        payload: {
          level: selectedLevel,
          note: trimmedNote,
        },
      });
    } catch (err: unknown) {
      console.error('Failed to change provider level:', err);
      const code = getApiErrorCode(err);

      if (code === 'level_changed_concurrently') {
        const msg = t('providers.changeLevel.concurrentToast');
        onClose();
        onConcurrentChange?.(msg);
        return;
      }

      if (code === 'provider_not_approved') {
        setConfirmDemoteStep(false);
        setErrorMessage(t('providers.changeLevel.errors.providerNotApproved'));
        return;
      }

      if (code === 'level_unchanged') {
        setConfirmDemoteStep(false);
        setErrorMessage(t('providers.changeLevel.errors.unchanged'));
        return;
      }

      if (code === 'validation_error') {
        setConfirmDemoteStep(false);
        setErrorMessage(t('providers.changeLevel.errors.validation'));
        return;
      }

      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setConfirmDemoteStep(false);
        setErrorMessage(t('providers.changeLevel.errors.permissionDenied'));
        return;
      }

      if (err instanceof ApiError && err.status === 404) {
        setConfirmDemoteStep(false);
        setErrorMessage(t('providers.changeLevel.errors.notFound'));
        return;
      }

      setConfirmDemoteStep(false);
      setErrorMessage(t('providers.changeLevel.errors.updateFailed'));
      return;
    } finally {
      submittingRef.current = false;
    }

    const targetLabel = t(`providers.levels.${selectedLevel}`);
    const displayName =
      provider.full_name || provider.phone || t('providers.details.providerFallback');

    onClose();
    onSuccess?.(
      updatedProvider,
      t(
        demoting
          ? 'providers.changeLevel.demotedToast'
          : 'providers.changeLevel.promotedToast',
        { name: displayName, level: targetLabel }
      )
    );
  };

  const handlePrimaryAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) {
      if (!isNoteValid) {
        setErrorMessage(t('providers.changeLevel.errors.noteRequiredShort'));
      }
      return;
    }

    if (demoting && !confirmDemoteStep) {
      setErrorMessage(null);
      setConfirmDemoteStep(true);
      return;
    }

    void submitLevelChange();
  };

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
        onClick={!isSubmitting ? onClose : undefined}
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
        aria-hidden="true"
      />

      {/* Modal Dialog */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-lg my-auto max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-colors ${
                demoting
                  ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900/50'
                  : 'bg-[#EAF7EC] dark:bg-emerald-950/40 text-[#38B449] dark:text-emerald-400 border-[#38B449]/20 dark:border-emerald-800/40'
              }`}
            >
              {demoting ? <TrendingDown className="w-5 h-5" /> : <TrendingUp className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight truncate">
                {t('providers.changeLevel.title')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {provider.full_name || provider.phone}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors cursor-pointer disabled:opacity-50"
            aria-label={t('providers.classification.closeModalAria')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handlePrimaryAction} className="p-6 space-y-5">
          {/* Current Level Summary */}
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                {t('providers.changeLevel.currentLevel')}
              </span>
              <div className="mt-1">
                <ProviderLevelBadge level={currentLevel} size="md" />
              </div>
            </div>

            {selectedLevel && selectedLevel !== currentLevel && (
              <div className="flex items-center gap-2.5">
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                <div className="text-right">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                    {t('providers.changeLevel.newLevel')}
                  </span>
                  <div className="mt-1">
                    <ProviderLevelBadge level={selectedLevel} size="md" />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Error Banner */}
          <AnimatePresence>
            {errorMessage && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 flex items-start gap-2.5 text-rose-700 dark:text-rose-300 text-xs font-medium"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                <span>{errorMessage}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait">
            {!confirmDemoteStep ? (
              <motion.div
                key="selection-step"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.16 }}
                className="space-y-5"
              >
                {/* Level Picker */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {t('providers.changeLevel.selectTargetLevel')}
                  </label>
                  <div className="space-y-2">
                    {PROVIDER_LEVEL_OPTIONS.map((option) => {
                      const isCurrent = currentLevel === option.value;
                      const isSelected = selectedLevel === option.value;
                      const Icon = LEVEL_ICONS[option.value];
                      const isOptionDemotion = isLevelDemotion(currentLevel, option.value);

                      return (
                        <button
                          key={option.value}
                          type="button"
                          disabled={isCurrent || !kycApproved || isSubmitting}
                          onClick={() => {
                            setSelectedLevel(option.value);
                            setErrorMessage(null);
                          }}
                          className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start gap-3 ${
                            isCurrent
                              ? 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 opacity-55 cursor-not-allowed'
                              : isSelected
                                ? isOptionDemotion
                                  ? 'bg-rose-50/70 dark:bg-rose-950/25 border-rose-400 dark:border-rose-700 ring-2 ring-rose-500/15 cursor-pointer'
                                  : 'bg-emerald-50/70 dark:bg-emerald-950/25 border-[#38B449] ring-2 ring-[#38B449]/15 cursor-pointer'
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/60 dark:hover:bg-slate-800/40 cursor-pointer'
                          }`}
                        >
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                              isCurrent
                                ? 'bg-slate-200/70 dark:bg-slate-700/70 text-slate-500'
                                : isSelected
                                  ? isOptionDemotion
                                    ? 'bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400'
                                    : 'bg-[#38B449]/15 text-[#38B449] dark:text-emerald-400'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                                {t(`providers.levels.${option.value}`)}
                              </span>
                              {isCurrent ? (
                                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                                  {t('providers.changeLevel.currentLevelBadge')}
                                </span>
                              ) : isSelected ? (
                                <span
                                  className={`w-5 h-5 rounded-full flex items-center justify-center text-white ${
                                    isOptionDemotion ? 'bg-rose-600' : 'bg-[#38B449]'
                                  }`}
                                >
                                  <Check className="w-3 h-3" />
                                </span>
                              ) : null}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {t(`providers.levelDescriptions.${option.value}`)}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Required Note */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="change-level-note"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {t('providers.changeLevel.adminNoteLabel')} <span className="text-rose-500">*</span>
                    </label>
                    <span
                      className={`text-[11px] font-medium tabular-nums ${
                        noteLength > 500
                          ? 'text-rose-600 dark:text-rose-400'
                          : noteLength > 0 && noteLength < 3
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {noteLength} / 500
                    </span>
                  </div>
                  <textarea
                    id="change-level-note"
                    rows={3}
                    maxLength={520}
                    disabled={isSubmitting || !kycApproved}
                    value={note}
                    onChange={(e) => {
                      setNote(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    placeholder={t('providers.changeLevel.notePlaceholder')}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449] transition-all resize-none"
                  />
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">
                    {t('providers.changeLevel.noteHint')}
                  </p>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="confirm-demote-step"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                transition={{ duration: 0.16 }}
                className="p-4 rounded-xl bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-full bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-rose-900 dark:text-rose-200">
                      {t('providers.changeLevel.confirmDemoteTitle')}
                    </h4>
                    <p className="text-xs text-rose-700 dark:text-rose-300 leading-relaxed">
                      {t('providers.changeLevel.confirmDemoteDesc', {
                        name: provider.full_name || provider.phone,
                        from: currentLevel ? t(`providers.levels.${currentLevel}`) : '—',
                        to: selectedLevel ? t(`providers.levels.${selectedLevel}`) : '—',
                      })}
                    </p>
                  </div>
                </div>

                <div className="px-3 py-2 rounded-lg bg-white/80 dark:bg-slate-900/60 border border-rose-200/70 dark:border-rose-900/40 text-xs text-slate-700 dark:text-slate-300">
                  <span className="font-semibold text-slate-500 dark:text-slate-400">
                    {t('providers.changeLevel.recordedNote')}
                  </span>
                  {trimmedNote}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Footer Actions */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            {confirmDemoteStep ? (
              <>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setConfirmDemoteStep(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/70 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                >
                  {t('common.back')}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{t('providers.changeLevel.confirmDemoteButton')}</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/70 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={!canSubmit}
                  className={`px-5 py-2 text-xs font-bold text-white rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    demoting
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : 'bg-brand-gradient hover:opacity-95'
                  }`}
                >
                  {isSubmitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : demoting ? (
                    <TrendingDown className="w-3.5 h-3.5" />
                  ) : (
                    <TrendingUp className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {demoting
                      ? t('providers.changeLevel.demoteButton')
                      : t('providers.changeLevel.promoteButton')}
                  </span>
                </button>
              </>
            )}
          </div>
        </form>
      </motion.div>
    </div>
  );
};

/**
 * Modal for promoting or demoting an approved Talent's level (`verified` -> `confirmed` -> `expert`).
 * Enforces a required trimmed note (3-500 chars), requires confirmation on demotion,
 * and maps backend `error.code` responses (`provider_not_approved`, `level_unchanged`,
 * `level_changed_concurrently`, `validation_error`) to actionable UI feedback.
 */
export const ChangeLevelModal: React.FC<ChangeLevelModalProps> = ({
  isOpen,
  provider,
  onClose,
  onSuccess,
  onConcurrentChange,
}) => {
  const effectiveLevel = getEffectiveProviderLevel(provider);

  return (
    <AnimatePresence>
      {isOpen && provider && (
        <ChangeLevelModalContent
          key={`${provider.id}-${effectiveLevel ?? 'none'}`}
          provider={provider}
          onClose={onClose}
          onSuccess={onSuccess}
          onConcurrentChange={onConcurrentChange}
        />
      )}
    </AnimatePresence>
  );
};
