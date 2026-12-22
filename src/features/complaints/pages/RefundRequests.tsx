import React, { useState } from 'react';
import {
  useRefundRequestsQuery,
  useApproveRefundMutation,
  useRejectRefundMutation,
} from '../hooks/useRefundRequests';
import { RefundRequestTable } from '../components/CaseTable';
import { CaseDetailsDrawer } from '../components/CaseDetailsDrawer';
import { CasePageHeader, CaseFilterToolbar } from '../components/CaseToolbar';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { formatMoney } from '../utils/complaintsFormatters';
import { useTranslation } from '../../../i18n';
import type { RefundRequestCase, ComplaintCase } from '../complaints.types';

/** Complaint refund requests page (`/refund-requests`) supporting claim approval and rejection. */
export const RefundRequests: React.FC = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRefundRequest, setSelectedRefundRequest] = useState<RefundRequestCase | null>(null);

  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    type: 'approve' | 'reject';
    caseItem: ComplaintCase | null;
  }>({
    isOpen: false,
    type: 'approve',
    caseItem: null,
  });

  const { data: response, isLoading, isError, error, refetch, isFetching } = useRefundRequestsQuery(
    page,
    20,
    statusFilter,
    searchQuery
  );

  const approveMutation = useApproveRefundMutation();
  const rejectMutation = useRejectRefundMutation();

  const refundRequests = (response?.data as RefundRequestCase[]) || [];
  const total = response?.metadata?.total ?? refundRequests.length;

  const handleConfirmAction = async () => {
    const { type, caseItem } = confirmModal;
    if (!caseItem) return;

    if (type === 'approve') {
      await approveMutation.mutateAsync({
        id: caseItem.id,
        notes: t('complaints.refundRequests.approveNote', {
          amount: formatMoney(
            caseItem.requested_refund_amount ?? caseItem.disputed_amount,
            caseItem.currency
          ),
        }),
      });
    } else {
      await rejectMutation.mutateAsync({
        id: caseItem.id,
        reason: t('complaints.refundRequests.rejectReason'),
      });
    }

    setConfirmModal({ isOpen: false, type: 'approve', caseItem: null });
    setSelectedRefundRequest(null);
  };

  return (
    <div className="space-y-6">
      <CasePageHeader
        title={t('complaints.refundRequests.title')}
        subtitle={t('complaints.refundRequests.subtitle')}
        isFetching={isFetching}
        onRefresh={() => refetch()}
      />

      <CaseFilterToolbar
        searchQuery={searchQuery}
        onSearchChange={(q) => { setSearchQuery(q); setPage(1); }}
        statusFilter={statusFilter}
        onStatusChange={(s) => { setStatusFilter(s); setPage(1); }}
        searchPlaceholder={t('complaints.refundRequests.searchPlaceholder')}
        statusLabel={t('complaints.refundRequests.statusLabel')}
      />

      <RefundRequestTable
        refundRequests={refundRequests}
        onViewDetails={setSelectedRefundRequest}
        isLoading={isLoading}
        isError={isError}
        errorMessage={error instanceof Error ? error.message : undefined}
        onRetry={() => refetch()}
        pagination={{ currentPage: page, pageSize: 20, totalItems: total, onPageChange: setPage }}
      />

      <CaseDetailsDrawer
        isOpen={Boolean(selectedRefundRequest)}
        onClose={() => setSelectedRefundRequest(null)}
        caseItem={selectedRefundRequest}
        title={t('complaints.refundRequests.drawerTitle')}
        subtitle={t('complaints.refundRequests.drawerSubtitle')}
        onApproveRefund={(item) => setConfirmModal({ isOpen: true, type: 'approve', caseItem: item })}
        onRejectRefund={(item) => setConfirmModal({ isOpen: true, type: 'reject', caseItem: item })}
        isActionLoading={approveMutation.isPending || rejectMutation.isPending}
      />

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({ isOpen: false, type: 'approve', caseItem: null })}
        onConfirm={handleConfirmAction}
        isLoading={approveMutation.isPending || rejectMutation.isPending}
        title={
          confirmModal.type === 'approve'
            ? t('complaints.refundRequests.approveTitle')
            : t('complaints.refundRequests.rejectTitle')
        }
        description={
          confirmModal.type === 'approve' ? (
            <p>
              {t('complaints.refundRequests.approveDescPrefix')}
              <strong className="text-slate-900 dark:text-white">
                {confirmModal.caseItem?.customer?.full_name ||
                  confirmModal.caseItem?.customer?.name ||
                  t('complaints.refundRequests.thisCustomer')}
              </strong>
              {t('complaints.refundRequests.approveDescMiddle')}
              <strong className="text-emerald-600 dark:text-emerald-400">
                {formatMoney(
                  confirmModal.caseItem?.requested_refund_amount ?? confirmModal.caseItem?.disputed_amount,
                  confirmModal.caseItem?.currency
                )}
              </strong>
              {t('complaints.refundRequests.approveDescSuffix')}
            </p>
          ) : (
            <p>
              {t('complaints.refundRequests.rejectDescPrefix')}
              <strong className="text-slate-900 dark:text-white">
                {confirmModal.caseItem?.case_number}
              </strong>
              {t('complaints.refundRequests.rejectDescSuffix')}
            </p>
          )
        }
        confirmText={
          confirmModal.type === 'approve'
            ? t('complaints.refundRequests.approveConfirm')
            : t('complaints.refundRequests.rejectConfirm')
        }
        variant={confirmModal.type === 'approve' ? 'success' : 'danger'}
      />
    </div>
  );
};
