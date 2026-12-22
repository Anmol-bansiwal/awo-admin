import React from 'react';
import { Users, Layers, ChevronDown } from 'lucide-react';
import { DataTable, type ColumnDef } from '../../../components/DataTable';
import { SearchBar } from '../../../components/SearchBar';
import {
  ProviderStatusBadge,
  ProviderKycStatusBadge,
  ProviderLevelBadge,
} from './ProviderStatus';
import { ProviderActions } from './ProviderActions';
import {
  PROVIDER_LEVEL_OPTIONS,
  getEffectiveProviderLevel,
  type Provider,
} from '../providers.types';
import { useTranslation } from '../../../i18n';

export interface ProviderTableProps {
  providers: Provider[];
  totalProviders: number;
  currentPage: number;
  pageSize: number;
  onPageChange: (newPage: number) => void;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  levelFilter?: string;
  onLevelFilterChange?: (level: string) => void;
  headerRightExtra?: React.ReactNode;
  searchPlaceholder?: string;
  emptyMessage?: string;
  onUserClick?: (provider: Provider) => void;
  onOpenSuspendModal: (provider: Provider) => void;
  onOpenReactivateModal: (provider: Provider) => void;
  onOpenKycModal: (provider: Provider) => void;
  onOpenChangeLevelModal?: (provider: Provider) => void;
  onOpenClassificationModal?: (provider: Provider) => void;
  onViewDetails?: (provider: Provider) => void;
}

/** Paginated service provider table with search toolbar, account/KYC badges, and row actions. */
export const ProviderTable: React.FC<ProviderTableProps> = ({
  providers,
  totalProviders,
  currentPage,
  pageSize,
  onPageChange,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  searchQuery,
  onSearchChange,
  levelFilter = '',
  onLevelFilterChange,
  headerRightExtra,
  searchPlaceholder,
  emptyMessage,
  onUserClick,
  onOpenSuspendModal,
  onOpenReactivateModal,
  onOpenKycModal,
  onOpenChangeLevelModal,
  onOpenClassificationModal,
  onViewDetails,
}) => {
  const { t } = useTranslation();
  const handleItemClick = onViewDetails || onUserClick;

  const columns: ColumnDef<Provider>[] = [
    {
      key: 'user',
      header: t('providers.list.columns.user'),
      render: (item) => {
        const fallbackAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(
          item.full_name || 'User'
        )}&background=38B449&color=fff`;

        return (
          <div className="flex items-center space-x-3 text-left w-full select-none">
            <img
              src={item.avatar_url || fallbackAvatar}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = fallbackAvatar;
              }}
              alt={item.full_name || t('providers.list.columns.user')}
              className="w-10 h-10 rounded-full object-cover shrink-0 ring-1 ring-slate-200 dark:ring-slate-700 group-hover:ring-2 group-hover:ring-[#38B449]/40 dark:group-hover:ring-emerald-500/40 transition-all"
            />
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-slate-900 dark:text-white truncate text-sm group-hover:text-[#38B449] dark:group-hover:text-emerald-400 group-hover:underline transition-colors">
                {item.full_name || '—'}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 truncate font-normal">
                {item.email || '—'}
              </span>
            </div>
          </div>
        );
      },
    },
    {
      key: 'phone',
      header: t('providers.list.columns.phone'),
      className: 'font-mono text-slate-600 dark:text-slate-400',
      render: (item) => item.phone || '—',
    },
   
    {
      key: 'account_status',
      header: t('providers.list.columns.accountStatus'),
      render: (item) => <ProviderStatusBadge status={item.status} />,
    },
    {
      key: 'kyc_status',
      header: t('providers.list.columns.kycStatus'),
      render: (item) => (
        <ProviderKycStatusBadge kycStatus={item.kyc_status ?? item.provider?.kyc_status} />
      ),
    },
    {
      key: 'level',
      header: t('providers.list.columns.level'),
      render: (item) => <ProviderLevelBadge level={getEffectiveProviderLevel(item)} />,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (item) => (
        <ProviderActions
          provider={item}
          onOpenSuspendModal={onOpenSuspendModal}
          onOpenReactivateModal={onOpenReactivateModal}
          onOpenKycModal={onOpenKycModal}
          onOpenChangeLevelModal={onOpenChangeLevelModal}
          onOpenClassificationModal={onOpenClassificationModal}
          onViewDetails={handleItemClick}
        />
      ),
    },
  ];

  const headerControl = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
        {/* Search Input */}
        <div className="w-full sm:w-80">
          <SearchBar
            value={searchQuery}
            onChange={onSearchChange}
            placeholder={searchPlaceholder || t('providers.list.searchPlaceholder')}
          />
        </div>

        {/* Level Filter Dropdown */}
        {onLevelFilterChange && (
          <div className="relative w-full sm:w-44">
            <Layers className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              aria-label={t('providers.list.filterByLevelAria')}
              value={levelFilter}
              onChange={(e) => onLevelFilterChange(e.target.value)}
              className="w-full appearance-none bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-xl py-2.5 pl-9 pr-8 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:focus:ring-emerald-500/30 focus:border-emerald-500 transition-all cursor-pointer"
            >
              <option value="">{t('providers.list.allLevels')}</option>
              {PROVIDER_LEVEL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {t(`providers.levels.${opt.value}`)}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        )}
      </div>

      {headerRightExtra}
    </div>
  );

  return (
    <DataTable<Provider>
      data={providers}
      columns={columns}
      keyExtractor={(item) => item.id}
      onRowClick={handleItemClick}
      headerControl={headerControl}
      isLoading={isLoading}
      loadingMessage={t('providers.list.loading')}
      isError={isError}
      errorMessage={errorMessage}
      onRetry={onRetry}
      emptyTitle={emptyMessage || t('providers.list.emptyMessage')}
      emptyMessage={
        searchQuery ? t('providers.list.emptyAdjustSearch') : t('providers.list.emptyCategory')
      }
      emptyIcon={<Users className="w-7 h-7 text-slate-400 dark:text-slate-500" />}
      pagination={{
        currentPage,
        pageSize,
        totalItems: totalProviders,
        onPageChange,
        itemName: t('providers.list.itemName'),
      }}
    />
  );
};
