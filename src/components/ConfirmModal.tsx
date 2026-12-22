import React, { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { useTranslation } from '../i18n';

export interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string | React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'success' | 'warning';
  isLoading?: boolean;
  zIndex?: string;
  onClose: () => void;
  onConfirm: () => void;
}

/**
 * Reusable confirmation dialog with `danger`, `success`, and `warning` visual variants.
 * Locks body scroll and supports `Escape` key dismissal while not loading.
 */
export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  description,
  confirmText,
  cancelText,
  variant = 'danger',
  isLoading = false,
  zIndex = 'z-60',
  onClose,
  onConfirm,
}) => {
  const { t } = useTranslation();
  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        if (!isLoading) {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isOpen, isLoading, onClose]);

  if (!isOpen) return null;

  const isDanger = variant === 'danger';
  const isSuccess = variant === 'success';

  return (
    <div className={`fixed inset-0 ${zIndex} overflow-y-auto animate-in fade-in duration-200`}>
      {/* Backdrop Overlay */}
      <div
        onClick={!isLoading ? onClose : undefined}
        className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs transition-opacity"
        aria-hidden="true"
      />

      <div className="min-h-screen px-4 flex items-center justify-center">
        <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 z-10 space-y-5 transform transition-all my-8">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isDanger
                    ? 'bg-[#BA1A1A40] text-[#BA1A1A] dark:text-rose-300 border border-[#BA1A1A]/30'
                    : isSuccess
                    ? 'bg-[#38B449]/10 dark:bg-[#38B449]/20 text-[#38B449] dark:text-[#55DB54] border border-[#38B449]/30'
                    : 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/50'
                }`}
              >
                {isDanger || variant === 'warning' ? (
                  <AlertTriangle className="w-5 h-5" />
                ) : (
                  <CheckCircle2 className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">{title}</h3>
              </div>
            </div>
            <button
              type="button"
              disabled={isLoading}
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Description Content */}
          <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
            {typeof description === 'string' ? <p>{description}</p> : description}
          </div>

          {/* Buttons Footer */}
          <div className="flex items-center justify-end space-x-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
            >
              {cancelText ?? t('common.cancel')}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={isLoading}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold text-white shadow-sm transition-all cursor-pointer flex items-center space-x-2 ${
                isDanger
                  ? 'bg-[#BA1A1A] hover:bg-[#a01616] shadow-rose-900/20'
                  : isSuccess
                  ? 'bg-brand-gradient hover:opacity-95 shadow-emerald-600/20'
                  : 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              <span>{isLoading ? t('common.processing') : (confirmText ?? t('common.confirm'))}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
