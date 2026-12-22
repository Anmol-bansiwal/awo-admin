import React, { useState } from 'react';
import { useDisputesQuery } from '../hooks/useDisputes';
import { DisputeTable } from '../components/CaseTable';
import { CaseDetailsDrawer } from '../components/CaseDetailsDrawer';
import { CasePageHeader, CaseFilterToolbar } from '../components/CaseToolbar';
import { useTranslation } from '../../../i18n';
import type { ProviderDispute } from '../complaints.types';

/** Provider disputes queue page (`/disputes`) with search and status filtering. */
export const Disputes: React.FC = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDispute, setSelectedDispute] = useState<ProviderDispute | null>(null);

  const { data: response, isLoading, isError, error, refetch, isFetching } = useDisputesQuery(
    page,
    20,
    statusFilter,
    searchQuery
  );

  const disputes = (response?.data as ProviderDispute[]) || [];
  const total = response?.metadata?.total ?? disputes.length;

  return (
    <div className="space-y-6">
      <CasePageHeader
        title={t('complaints.disputes.title')}
        subtitle={t('complaints.disputes.subtitle')}
        isFetching={isFetching}
        onRefresh={() => refetch()}
      />

      <CaseFilterToolbar
        searchQuery={searchQuery}
        onSearchChange={(q) => { setSearchQuery(q); setPage(1); }}
        statusFilter={statusFilter}
        onStatusChange={(s) => { setStatusFilter(s); setPage(1); }}
        searchPlaceholder={t('complaints.disputes.searchPlaceholder')}
        statusLabel={t('complaints.disputes.statusLabel')}
      />

      <DisputeTable
        disputes={disputes}
        onViewDetails={setSelectedDispute}
        isLoading={isLoading}
        isError={isError}
        errorMessage={error instanceof Error ? error.message : undefined}
        onRetry={() => refetch()}
        pagination={{ currentPage: page, pageSize: 20, totalItems: total, onPageChange: setPage }}
      />

      <CaseDetailsDrawer
        isOpen={Boolean(selectedDispute)}
        onClose={() => setSelectedDispute(null)}
        caseItem={selectedDispute}
        title={t('complaints.disputes.drawerTitle')}
        subtitle={t('complaints.disputes.drawerSubtitle')}
      />
    </div>
  );
};
