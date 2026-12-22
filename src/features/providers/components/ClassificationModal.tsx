import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Briefcase, Loader2, X } from 'lucide-react';
import { isProviderKycApproved, type Provider } from '../providers.types';
import {
  useProviderDetailsQuery,
  useUpdateClassificationMutation,
} from '../hooks/useProviders';
import { ApiError, getApiErrorCode } from '../../../api/apiUtils';
import { useTranslation } from '../../../i18n';
import { ClassificationFields } from './ClassificationFields';

export interface ClassificationModalProps {
  isOpen: boolean;
  provider: Provider | null;
  onClose: () => void;
  onSuccess?: (updatedProvider: Provider, message: string) => void;
}

interface ClassificationModalContentProps {
  provider: Provider;
  isDetailLoading: boolean;
  onClose: () => void;
  onSuccess?: (updatedProvider: Provider, message: string) => void;
}

const ClassificationModalContent: React.FC<ClassificationModalContentProps> = ({
  provider,
  isDetailLoading,
  onClose,
  onSuccess,
}) => {
  const { t } = useTranslation();
  const initialCategoryId = provider.classification?.approved_category?.id ?? '';
  const initialYears =
    provider.classification?.years_in_trade !== null &&
    provider.classification?.years_in_trade !== undefined
      ? String(provider.classification.years_in_trade)
      : '';

  const [selectedCategoryId, setSelectedCategoryId] = useState(initialCategoryId);
  const [yearsInput, setYearsInput] = useState(initialYears);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const updateMutation = useUpdateClassificationMutation();
  const isSubmitting = updateMutation.isPending;
  const submittingRef = useRef(false);

  const kycApproved = isProviderKycApproved(provider);

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSubmitting, onClose]);

  const trimmedYears = yearsInput.trim();
  const parsedYears = trimmedYears === '' ? undefined : Number(trimmedYears);
  const isYearsValid =
    parsedYears === undefined ||
    (Number.isInteger(parsedYears) && parsedYears >= 0 && parsedYears <= 60);

  const hasAtLeastOneField = Boolean(selectedCategoryId) || parsedYears !== undefined;
  const canSubmit = kycApproved && hasAtLeastOneField && isYearsValid && !isSubmitting;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;

    if (!kycApproved) {
      setErrorMessage(t('providers.classification.errors.kycRequired'));
      return;
    }

    if (!isYearsValid) {
      setErrorMessage(t('providers.classification.errors.yearsWholeRange'));
      return;
    }

    if (!hasAtLeastOneField) {
      setErrorMessage(t('providers.classification.errors.atLeastOne'));
      return;
    }

    setErrorMessage(null);
    submittingRef.current = true;

    let updatedProvider: Provider;
    try {
      updatedProvider = await updateMutation.mutateAsync({
        id: provider.id,
        payload: {
          ...(selectedCategoryId ? { category_id: selectedCategoryId } : {}),
          ...(parsedYears !== undefined ? { years_in_trade: parsedYears } : {}),
        },
      });
    } catch (err: unknown) {
      console.error('Failed to update provider classification:', err);
      const code = getApiErrorCode(err);

      if (code === 'validation_error') {
        setErrorMessage(t('providers.classification.errors.validation'));
        return;
      }

      if (code === 'category_not_found') {
        setErrorMessage(t('providers.classification.errors.categoryNotFound'));
        return;
      }

      if (code === 'provider_not_approved') {
        setErrorMessage(t('providers.classification.errors.providerNotApproved'));
        return;
      }

      if (code === 'not_found' || (err instanceof ApiError && err.status === 404)) {
        setErrorMessage(t('providers.classification.errors.notFound'));
        return;
      }

      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setErrorMessage(t('providers.classification.errors.permissionDenied'));
        return;
      }

      setErrorMessage(t('providers.classification.errors.saveFailed'));
      return;
    } finally {
      submittingRef.current = false;
    }

    const displayName =
      provider.full_name || provider.phone || t('providers.details.providerFallback');
    onClose();
    onSuccess?.(
      updatedProvider,
      t('providers.classification.successToast', { name: displayName })
    );
  };

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
        onClick={!isSubmitting ? onClose : undefined}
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
            <div className="w-10 h-10 rounded-xl bg-[#EAF7EC] dark:bg-emerald-950/40 text-[#38B449] dark:text-emerald-400 border border-[#38B449]/20 dark:border-emerald-800/40 flex items-center justify-center shrink-0">
              <Briefcase className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight truncate">
                {t('providers.classification.modalTitle')}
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

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {t('providers.classification.modalInfo')}
          </div>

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

          {isDetailLoading && !provider.classification ? (
            <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-[#38B449]" />
              <span>{t('providers.classification.loadingCurrent')}</span>
            </div>
          ) : (
            <ClassificationFields
              idPrefix="edit-classification"
              declaredCategoryIds={provider.provider?.category_ids || []}
              approvedCategory={provider.classification?.approved_category}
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
              disabled={!kycApproved || isSubmitting}
              optional={true}
            />
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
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
              className="px-5 py-2 text-xs font-bold text-white bg-brand-gradient hover:opacity-95 rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{t('providers.classification.saveButton')}</span>
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

/**
 * Modal for setting or updating an approved Talent's matched trade (`category_id`)
 * and `years_in_trade` (`0-60`) via `PATCH /api/v1/admin/providers/:id/classification`.
 */
export const ClassificationModal: React.FC<ClassificationModalProps> = ({
  isOpen,
  provider,
  onClose,
  onSuccess,
}) => {
  // Fetch full detail when opened from list rows that may omit provider.category_ids or classification
  const { data: detailProvider, isLoading: isDetailLoading } = useProviderDetailsQuery(
    isOpen && provider?.id ? provider.id : ''
  );
  const resolvedProvider = detailProvider ?? provider;

  const key = resolvedProvider
    ? `${resolvedProvider.id}-${detailProvider ? 'detail' : 'row'}-${resolvedProvider.classification?.approved_category?.id ?? 'none'}-${resolvedProvider.classification?.years_in_trade ?? 'none'}`
    : 'empty';

  return (
    <AnimatePresence>
      {isOpen && resolvedProvider && (
        <ClassificationModalContent
          key={key}
          provider={resolvedProvider}
          isDetailLoading={isDetailLoading}
          onClose={onClose}
          onSuccess={onSuccess}
        />
      )}
    </AnimatePresence>
  );
};
