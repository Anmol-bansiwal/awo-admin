import React from 'react';
import { Briefcase, Calendar, ChevronDown, Loader2 } from 'lucide-react';
import { useCategoriesQuery } from '../../notifications-content/hooks/useCategories';
import { useTranslation } from '../../../i18n';
import type { ApprovedCategorySummary } from '../providers.types';

export interface ClassificationFieldsProps {
  declaredCategoryIds?: string[];
  approvedCategory?: ApprovedCategorySummary | null;
  selectedCategoryId: string;
  onCategoryChange: (categoryId: string) => void;
  yearsInput: string;
  onYearsChange: (years: string) => void;
  disabled?: boolean;
  optional?: boolean;
  idPrefix?: string;
}

/**
 * Shared single-trade picker (from `provider.category_ids` + `GET /admin/categories`)
 * and `years_in_trade` (0-60) input reused across KYC Approval and Edit Classification modals.
 */
export const ClassificationFields: React.FC<ClassificationFieldsProps> = ({
  declaredCategoryIds = [],
  approvedCategory,
  selectedCategoryId,
  onCategoryChange,
  yearsInput,
  onYearsChange,
  disabled = false,
  optional = true,
  idPrefix = 'classification',
}) => {
  const { t } = useTranslation();
  const { data: allCategories = [], isLoading: isCategoriesLoading } = useCategoriesQuery();

  const categoryById = new Map(allCategories.map((c) => [c.id, c]));

  // Declared trades from provider.category_ids
  const declaredOptions = declaredCategoryIds.map((catId) => {
    const match = categoryById.get(catId);
    return {
      id: catId,
      name: match?.name || catId,
      isActive: match ? match.is_active : true,
    };
  });

  // Include current approvedCategory if not in declaredCategoryIds
  if (approvedCategory && !declaredOptions.some((o) => o.id === approvedCategory.id)) {
    const match = categoryById.get(approvedCategory.id);
    declaredOptions.unshift({
      id: approvedCategory.id,
      name: match?.name || approvedCategory.name,
      isActive: match ? match.is_active : true,
    });
  }

  // Fallback to active categories when the Talent has no declared category_ids
  const activeFallbackOptions = allCategories
    .filter((cat) => cat.is_active && !declaredOptions.some((o) => o.id === cat.id))
    .map((cat) => ({
      id: cat.id,
      name: cat.name,
      isActive: true,
    }));

  const showFallbackAll = declaredCategoryIds.length === 0;
  const trimmedYears = yearsInput.trim();
  const parsedYears = trimmedYears === '' ? null : Number(trimmedYears);
  const yearsInvalid =
    trimmedYears !== '' &&
    (parsedYears === null || !Number.isInteger(parsedYears) || parsedYears < 0 || parsedYears > 60);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
      {/* Trade Picker */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={`${idPrefix}-category`}
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            {t('providers.classification.approvedTrade')}{' '}
            {optional ? (
              <span className="text-slate-400 font-normal">
                {t('providers.classification.optionalTag')}
              </span>
            ) : null}
          </label>
          {isCategoriesLoading && <Loader2 className="w-3 h-3 animate-spin text-slate-400" />}
        </div>

        <div className="relative">
          <Briefcase className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            id={`${idPrefix}-category`}
            value={selectedCategoryId}
            disabled={disabled || isCategoriesLoading}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="w-full appearance-none bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl py-2.5 pl-9 pr-8 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449] transition-all cursor-pointer disabled:opacity-60"
          >
            <option value="">{t('providers.classification.notSpecified')}</option>

            {declaredOptions.length > 0 && (
              <optgroup label={t('providers.classification.declaredTradesGroup')}>
                {declaredOptions.map((opt) => (
                  <option key={opt.id} value={opt.id} disabled={!opt.isActive}>
                    {opt.name}
                    {!opt.isActive ? t('providers.classification.inactiveSuffix') : ''}
                  </option>
                ))}
              </optgroup>
            )}

            {showFallbackAll && activeFallbackOptions.length > 0 && (
              <optgroup label={t('providers.classification.activeCategoriesGroup')}>
                {activeFallbackOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-snug">
          {declaredCategoryIds.length > 0
            ? t('providers.classification.declaredTradesHint')
            : t('providers.classification.fallbackTradesHint')}
        </p>
      </div>

      {/* Years in Trade Input */}
      <div className="space-y-1.5">
        <label
          htmlFor={`${idPrefix}-years`}
          className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
        >
          {t('providers.classification.yearsInTrade')}{' '}
          {optional ? (
            <span className="text-slate-400 font-normal">
              {t('providers.classification.optionalTag')}
            </span>
          ) : null}
        </label>

        <div className="relative">
          <Calendar className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id={`${idPrefix}-years`}
            type="number"
            min={0}
            max={60}
            step={1}
            inputMode="numeric"
            disabled={disabled}
            value={yearsInput}
            onChange={(e) => onYearsChange(e.target.value)}
            placeholder={t('providers.classification.yearsPlaceholder')}
            className={`w-full bg-white dark:bg-slate-800 border text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 rounded-xl py-2.5 pl-9 pr-3 text-xs font-medium focus:outline-none focus:ring-2 transition-all ${
              yearsInvalid
                ? 'border-rose-400 dark:border-rose-600 focus:ring-rose-500/20 focus:border-rose-500'
                : 'border-slate-200 dark:border-slate-700 focus:ring-[#38B449]/25 focus:border-[#38B449]'
            }`}
          />
        </div>

        <p
          className={`text-[11px] leading-snug ${
            yearsInvalid
              ? 'text-rose-600 dark:text-rose-400 font-medium'
              : 'text-slate-400 dark:text-slate-500'
          }`}
        >
          {yearsInvalid
            ? t('providers.classification.yearsInvalid')
            : t('providers.classification.yearsHint')}
        </p>
      </div>
    </div>
  );
};
