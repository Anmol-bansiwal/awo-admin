import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  ChevronDown,
  ExternalLink,
  History,
  Layers,
  ListPlus,
  RotateCcw,
  Wrench,
} from 'lucide-react';
import { AwoLoader } from '../../../components/AwoLoader';
import { StatusBadge } from '../../../components/StatusBadge';
import { ToastAlert, type ToastMessage } from '../../../components/ToastAlert';
import { useCategoriesQuery } from '../../notifications-content/hooks/useCategories';
import type { CatalogChangeEntity } from '../catalogue.types';
import { CatalogHistoryTab } from '../components/CatalogHistoryTab';
import { OptionsTab } from '../components/OptionsTab';
import { PackagesTab } from '../components/PackagesTab';
import { ServicesTab } from '../components/ServicesTab';

type CatalogueTabKey = 'packages' | 'services' | 'options' | 'history';
type ActiveStatusFilter = 'all' | 'active' | 'inactive';

/**
 * Catalogue management page (`/catalogue`) covering packages & level prices,
 * services, fixed-price options, and before/after audit history per trade.
 */
export const Catalogue: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const {
    data: categories = [],
    isLoading: isCategoriesLoading,
    isError: isCategoriesError,
    refetch: refetchCategories,
  } = useCategoriesQuery();

  const [selectedCategoryId, setSelectedCategoryId] = useState(
    () => searchParams.get('category_id') || ''
  );
  const [activeTab, setActiveTab] = useState<CatalogueTabKey>('packages');
  const [statusFilter, setStatusFilter] = useState<ActiveStatusFilter>('all');

  // History cross-filter state
  const [historyEntityFilter, setHistoryEntityFilter] = useState<CatalogChangeEntity | 'all'>('all');
  const [historyEntityIdFilter, setHistoryEntityIdFilter] = useState('');

  const [toastMessage, setToastMessage] = useState<ToastMessage | null>(null);

  const showToast = (type: ToastMessage['type'], text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  const selectedCategory =
    categories.find((c) => c.id === selectedCategoryId) ||
    categories.find((c) => c.is_active) ||
    categories[0] ||
    null;

  const effectiveCategoryId = selectedCategory?.id || '';
  const isActiveBoolFilter =
    statusFilter === 'active' ? true : statusFilter === 'inactive' ? false : undefined;

  const handleCategoryChange = (nextId: string) => {
    setSelectedCategoryId(nextId);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextId) {
        next.set('category_id', nextId);
      } else {
        next.delete('category_id');
      }
      return next;
    });
  };

  const handleOpenHistoryForItem = (entity: CatalogChangeEntity, entityId: string) => {
    setHistoryEntityFilter(entity);
    setHistoryEntityIdFilter(entityId);
    setActiveTab('history');
  };

  return (
    <div className="space-y-6">
      <ToastAlert toast={toastMessage} onClose={() => setToastMessage(null)} />

      {/* Top Trade Picker & Tabs Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#38B449] shrink-0" />
              <span>Service Catalogue &amp; Pricing</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage trade package price bands (Verified, Confirmed, Expert), services, options, and edit history.
            </p>
          </div>

          {/* Trade Selector */}
          <div className="flex flex-wrap items-center gap-2.5">
            {activeTab !== 'history' && (
              <>
                <div className="relative min-w-[220px] sm:min-w-[260px]">
                  <select
                    aria-label="Select trade"
                    disabled={isCategoriesLoading || categories.length === 0}
                    value={effectiveCategoryId}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className="w-full appearance-none bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl py-2.5 pl-3.5 pr-9 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449] cursor-pointer disabled:opacity-60"
                  >
                    {categories.length === 0 ? (
                      <option value="">No trades available</option>
                    ) : (
                      categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                          {!cat.is_active ? ' (Inactive)' : ''}
                        </option>
                      ))
                    )}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                {selectedCategory && (
                  <StatusBadge
                    label={selectedCategory.is_active ? 'Trade Active' : 'Trade Off'}
                    variant={selectedCategory.is_active ? 'success' : 'neutral'}
                    dot
                    shape="pill"
                    uppercase={false}
                  />
                )}
              </>
            )}

            <button
              type="button"
              onClick={() => navigate('/service-categories')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/70 text-xs font-semibold text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            >
              <span>Manage Trades</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs + Active Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-slate-100 dark:border-slate-800/80">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 rounded-xl self-start">
            {(
              [
                {
                  key: 'packages',
                  label: 'Packages & Prices',
                  icon: <Layers className="w-3.5 h-3.5" />,
                },
                {
                  key: 'services',
                  label: 'Services',
                  icon: <Wrench className="w-3.5 h-3.5" />,
                },
                {
                  key: 'options',
                  label: 'Options',
                  icon: <ListPlus className="w-3.5 h-3.5" />,
                },
                {
                  key: 'history',
                  label: 'History',
                  icon: <History className="w-3.5 h-3.5" />,
                },
              ] as { key: CatalogueTabKey; label: string; icon: React.ReactNode }[]
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs transition-all cursor-pointer ${
                  activeTab === tab.key
                    ? 'bg-white dark:bg-slate-900 text-[#38B449] dark:text-emerald-400 font-bold shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {activeTab !== 'history' && (
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100/80 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/60 rounded-xl self-start sm:self-auto">
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'active', label: 'Active' },
                  { key: 'inactive', label: 'Inactive' },
                ] as { key: ActiveStatusFilter; label: string }[]
              ).map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setStatusFilter(f.key)}
                  className={`px-3 py-1 rounded-lg text-[11px] transition-all cursor-pointer ${
                    statusFilter === f.key
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 font-medium'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      {activeTab === 'history' ? (
        <CatalogHistoryTab
          entityFilter={historyEntityFilter}
          entityIdFilter={historyEntityIdFilter}
          onChangeEntityFilter={(entity) => setHistoryEntityFilter(entity)}
          onClearEntityIdFilter={() => setHistoryEntityIdFilter('')}
        />
      ) : isCategoriesLoading ? (
        <div className="py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-center">
          <AwoLoader size="sm" message="Loading trades..." />
        </div>
      ) : isCategoriesError ? (
        <div className="p-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-center space-y-3">
          <AlertCircle className="w-9 h-9 text-rose-500 mx-auto" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Unable to Load Trades
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Could not load service categories right now.
          </p>
          <button
            type="button"
            onClick={() => void refetchCategories()}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-gradient text-white text-xs font-bold rounded-xl cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      ) : !effectiveCategoryId ? (
        <div className="p-10 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-center space-y-2">
          <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">No Trades Found</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Create or activate a trade in Service Categories first to configure its catalogue.
          </p>
        </div>
      ) : activeTab === 'packages' ? (
        <PackagesTab
          categoryId={effectiveCategoryId}
          categoryName={selectedCategory?.name || ''}
          isActiveFilter={isActiveBoolFilter}
          onOpenHistory={handleOpenHistoryForItem}
          onToast={showToast}
        />
      ) : activeTab === 'services' ? (
        <ServicesTab
          categoryId={effectiveCategoryId}
          categoryName={selectedCategory?.name || ''}
          isActiveFilter={isActiveBoolFilter}
          onOpenHistory={handleOpenHistoryForItem}
          onToast={showToast}
        />
      ) : (
        <OptionsTab
          categoryId={effectiveCategoryId}
          categoryName={selectedCategory?.name || ''}
          isActiveFilter={isActiveBoolFilter}
          onOpenHistory={handleOpenHistoryForItem}
          onToast={showToast}
        />
      )}
    </div>
  );
};
