import React, { useState } from 'react';
import { useEscalationsQuery } from '../hooks/useEscalations';
import { EscalationTable } from '../components/CaseTable';
import { CaseDetailsDrawer } from '../components/CaseDetailsDrawer';
import { CasePageHeader, CaseFilterToolbar } from '../components/CaseToolbar';
import { useTranslation } from '../../../i18n';
import type { EscalationCase } from '../complaints.types';

/** High-priority escalation queue page (`/escalations`) with status and severity filters. */
export const Escalations: React.FC = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEscalation, setSelectedEscalation] = useState<EscalationCase | null>(null);

  const { data: response, isLoading, isError, error, refetch, isFetching } = useEscalationsQuery(
    page,
    20,
    statusFilter,
    searchQuery,
    priorityFilter
  );

  const escalations = (response?.data as EscalationCase[]) || [];
  const total = response?.metadata?.total ?? escalations.length;

  return (
    <div className="space-y-6">
      <CasePageHeader
        title={t('complaints.escalations.title')}
        subtitle={t('complaints.escalations.subtitle')}
        isFetching={isFetching}
        onRefresh={() => refetch()}
      />

      <CaseFilterToolbar
        searchQuery={searchQuery}
        onSearchChange={(q) => { setSearchQuery(q); setPage(1); }}
        statusFilter={statusFilter}
        onStatusChange={(s) => { setStatusFilter(s); setPage(1); }}
        priorityFilter={priorityFilter}
        onPriorityChange={(p) => { setPriorityFilter(p); setPage(1); }}
        searchPlaceholder={t('complaints.escalations.searchPlaceholder')}
      />

      <EscalationTable
        escalations={escalations}
        onViewDetails={setSelectedEscalation}
        isLoading={isLoading}
        isError={isError}
        errorMessage={error instanceof Error ? error.message : undefined}
        onRetry={() => refetch()}
        pagination={{ currentPage: page, pageSize: 20, totalItems: total, onPageChange: setPage }}
      />

      <CaseDetailsDrawer
        isOpen={Boolean(selectedEscalation)}
        onClose={() => setSelectedEscalation(null)}
        caseItem={selectedEscalation}
        title={t('complaints.escalations.drawerTitle')}
        subtitle={t('complaints.escalations.drawerSubtitle')}
      />
    </div>
  );
};
