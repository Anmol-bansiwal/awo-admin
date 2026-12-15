import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  Loader2,
  MessageSquareWarning,
  Phone,
  RefreshCw,
  Scale,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import {
  useComplaintsQuery,
  useOpenComplaintsCountQuery,
  useSettleComplaintMutation,
} from '../hooks/useComplaints';
import type { ComplaintResponsible, JobComplaint } from '../complaints.types';
import { DataTable, type ColumnDef } from '../../../components/DataTable';
import { DetailsDrawer } from '../../../components/DetailsDrawer';
import { StatusBadge } from '../../../components/StatusBadge';
import { ToastAlert, type ToastMessage } from '../../../components/ToastAlert';
import { formatDateTime } from '../../../utils/formatters';
import { ApiError, getApiErrorCode } from '../../../api/apiUtils';

type ComplaintStatusFilter = 'all' | 'open' | 'settled';

const PAGE_SIZE = 20;

const RESPONSIBLE_LABELS: Record<ComplaintResponsible, string> = {
  provider: 'The Talent',
  awo: 'AWO',
  customer: 'The client',
  none: 'Nobody / no problem found',
};

const RESPONSIBLE_OPTIONS: {
  value: ComplaintResponsible;
  label: string;
  description: string;
  warning?: string;
}[] = [
  {
    value: 'provider',
    label: 'The Talent',
    description: 'The job does not count for the Talent and no payout is due.',
    warning: 'This also records a poor-workmanship case.',
  },
  {
    value: 'awo',
    label: 'AWO',
    description: 'The job counts for the Talent; no poor-workmanship case.',
  },
  {
    value: 'customer',
    label: 'The client',
    description: 'The job counts for the Talent; no poor-workmanship case.',
  },
  {
    value: 'none',
    label: 'Nobody / no problem found',
    description: 'The job counts for the Talent; no poor-workmanship case.',
  },
];

/**
 * Customer job complaints queue (`GET /api/v1/admin/complaints`).
 * Supports filtering (`All` / `Open` / `Settled`), inspection drawer,
 * and settlement decisions (`POST /api/v1/admin/complaints/:id/settle`).
 */
export const Complaints: React.FC = () => {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<ComplaintStatusFilter>('all');
  const [selectedComplaint, setSelectedComplaint] = useState<JobComplaint | null>(null);

  // Settle modal state
  const [settlingComplaint, setSettlingComplaint] = useState<JobComplaint | null>(null);
  const [responsible, setResponsible] = useState<ComplaintResponsible>('provider');
  const [settlementNote, setSettlementNote] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<ToastMessage | null>(null);
  const submittingRef = useRef(false);

  const {
    data: response,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useComplaintsQuery(
    page,
    PAGE_SIZE,
    statusFilter === 'all' ? undefined : statusFilter
  );

  const { data: openCount = 0 } = useOpenComplaintsCountQuery();
  const settleMutation = useSettleComplaintMutation();

  const complaints = response?.data ?? [];
  const total = response?.metadata?.total ?? complaints.length;

  const showToast = (type: ToastMessage['type'], text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  useEffect(() => {
    if (!settlingComplaint) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !settleMutation.isPending) {
        setSettlingComplaint(null);
        setModalError(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [settlingComplaint, settleMutation.isPending]);

  const openSettleModal = (complaint: JobComplaint) => {
    setSettlingComplaint(complaint);
    setResponsible('provider');
    setSettlementNote('');
    setModalError(null);
  };

  const closeSettleModal = () => {
    if (settleMutation.isPending) return;
    setSettlingComplaint(null);
    setSettlementNote('');
    setModalError(null);
  };

  const trimmedNote = settlementNote.trim();
  const noteLength = trimmedNote.length;
  const isNoteValid = noteLength >= 3 && noteLength <= 1000;

  const handleSettleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settlingComplaint || submittingRef.current) return;

    if (!isNoteValid) {
      setModalError('Please enter a settlement note between 3 and 1,000 characters.');
      return;
    }

    setModalError(null);
    submittingRef.current = true;

    let settledRecord: JobComplaint;
    try {
      settledRecord = await settleMutation.mutateAsync({
        id: settlingComplaint.id,
        providerId: settlingComplaint.provider?.id,
        payload: {
          responsible,
          note: trimmedNote,
        },
      });
    } catch (err: unknown) {
      console.error('Failed to settle complaint:', err);
      const code = getApiErrorCode(err);

      if (code === 'complaint_not_found') {
        setSettlingComplaint(null);
        setSelectedComplaint(null);
        showToast('error', 'Complaint not found. List refreshed.');
        void refetch();
        return;
      }

      if (code === 'complaint_not_open') {
        setSettlingComplaint(null);
        showToast('info', 'This complaint has already been settled. List refreshed.');
        void refetch();
        return;
      }

      if (code === 'validation_error') {
        setModalError('Please select who is responsible and enter a note (3–1,000 characters).');
        return;
      }

      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setModalError('You do not have permission to settle customer complaints.');
        return;
      }

      setModalError('Unable to settle complaint right now. Please try again.');
      return;
    } finally {
      submittingRef.current = false;
    }

    if (selectedComplaint?.id === settledRecord.id) {
      setSelectedComplaint(settledRecord);
    }
    setSettlingComplaint(null);
    setSettlementNote('');

    showToast(
      'success',
      responsible === 'provider'
        ? 'Complaint settled. A poor-workmanship case was recorded automatically.'
        : 'Complaint settled. The job now counts toward the Talent’s level.'
    );
  };

  const columns: ColumnDef<JobComplaint>[] = [
    {
      key: 'job',
      header: 'Job & Category',
      render: (row) => (
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-100 dark:border-rose-900/40">
            <MessageSquareWarning className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="font-bold text-slate-900 dark:text-white text-xs block truncate">
              {row.category || 'Service job'}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 tabular-nums">
              <Calendar className="w-3 h-3 shrink-0" />
              <span>{row.job_date}</span>
              {row.start_time ? <span>· {row.start_time}</span> : null}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Client',
      render: (row) => (
        <div className="min-w-0">
          <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs block truncate">
            {row.customer?.full_name || '—'}
          </span>
          <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 block">
            {row.customer?.phone || '—'}
          </span>
        </div>
      ),
    },
    {
      key: 'provider',
      header: 'Talent',
      render: (row) => (
        <div className="min-w-0">
          {row.provider?.id ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/providers/${row.provider!.id}`);
              }}
              className="font-semibold text-slate-800 dark:text-slate-200 hover:text-[#38B449] dark:hover:text-emerald-400 hover:underline text-xs block truncate text-left cursor-pointer"
            >
              {row.provider.full_name || '—'}
            </button>
          ) : (
            <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs block truncate">
              {row.provider?.full_name || '—'}
            </span>
          )}
          <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 block">
            {row.provider?.phone || '—'}
          </span>
        </div>
      ),
    },
    {
      key: 'reason',
      header: 'Reported Problem',
      render: (row) => (
        <div className="max-w-xs min-w-0 space-y-0.5">
          <p className="text-xs text-slate-700 dark:text-slate-200 line-clamp-2 leading-snug">
            {row.reason}
          </p>
          <span className="text-[11px] text-slate-400 dark:text-slate-500 block">
            Reported {formatDateTime(row.created_at)}
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status & Decision',
      render: (row) => {
        const isOpen = row.status === 'open';
        return (
          <div className="flex flex-col items-start gap-1">
            <StatusBadge
              label={isOpen ? 'Open' : 'Settled'}
              variant={isOpen ? 'warning' : 'success'}
              dot
              pulseDot={isOpen}
              shape="pill"
              uppercase={false}
            />
            {!isOpen && row.responsible && (
              <span
                className={`text-[11px] font-semibold ${
                  row.responsible === 'provider'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {RESPONSIBLE_LABELS[row.responsible] ?? row.responsible}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center justify-end gap-2"
        >
          {row.status === 'open' && (
            <button
              type="button"
              onClick={() => openSettleModal(row)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-gradient hover:opacity-95 text-white text-xs font-bold shadow-xs transition-all cursor-pointer active:scale-[0.98]"
            >
              <Scale className="w-3.5 h-3.5 shrink-0" />
              <span>Settle</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setSelectedComplaint(row)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-[#38B449] dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
            title="Inspect Complaint"
            aria-label="Inspect complaint"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  const headerControl = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="inline-flex items-center gap-1 p-1 bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 rounded-xl">
        {(
          [
            { key: 'all', label: 'All' },
            { key: 'open', label: openCount > 0 ? `Open (${openCount})` : 'Open' },
            { key: 'settled', label: 'Settled' },
          ] as { key: ComplaintStatusFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setStatusFilter(tab.key);
              setPage(1);
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer ${
              statusFilter === tab.key
                ? 'bg-white dark:bg-slate-900 text-[#38B449] dark:text-emerald-400 font-bold shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3 ml-auto">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 hidden sm:inline">
          Open complaints hold payout &amp; level credit until settled
        </span>
        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <ToastAlert toast={toastMessage} onClose={() => setToastMessage(null)} />

      <DataTable<JobComplaint>
        data={complaints}
        columns={columns}
        keyExtractor={(row) => row.id}
        onRowClick={setSelectedComplaint}
        headerControl={headerControl}
        isLoading={isLoading}
        loadingMessage="Loading customer complaints..."
        isError={isError}
        errorMessage={
          error instanceof ApiError && (error.status === 401 || error.status === 403)
            ? 'You do not have permission to view customer complaints.'
            : error instanceof ApiError && error.status === 404
            ? 'Customer complaints are not available on this server version yet. Ensure the latest staging backend changes are active and retry.'
            : 'Unable to load customer complaints right now. Please try again.'
        }
        onRetry={() => void refetch()}
        emptyTitle={
          statusFilter === 'open'
            ? 'No open complaints'
            : statusFilter === 'settled'
            ? 'No settled complaints yet'
            : 'No customer complaints'
        }
        emptyMessage="Client complaints reported after a job end code will appear here for review."
        emptyIcon={<MessageSquareWarning className="w-7 h-7 text-slate-400 dark:text-slate-500" />}
        pagination={{
          currentPage: response?.metadata?.page ?? page,
          pageSize: response?.metadata?.page_size ?? PAGE_SIZE,
          totalItems: total,
          onPageChange: setPage,
          itemName: 'complaints',
        }}
      />

      {/* Complaint Details Drawer */}
      <DetailsDrawer
        isOpen={Boolean(selectedComplaint)}
        onClose={() => setSelectedComplaint(null)}
        title="Complaint Details"
        subtitle="Job complaint timeline and settlement record"
        icon={
          <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center border border-rose-100 dark:border-rose-800/40 shrink-0">
            <MessageSquareWarning className="w-5 h-5" />
          </div>
        }
        maxWidthClassName="max-w-xl"
        footer={
          selectedComplaint?.status === 'open' ? (
            <div className="flex items-center justify-end gap-3 w-full">
              <button
                type="button"
                onClick={() => openSettleModal(selectedComplaint)}
                className="px-4 py-2.5 rounded-xl bg-brand-gradient hover:opacity-95 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
              >
                <Scale className="w-4 h-4" />
                <span>Settle Complaint</span>
              </button>
            </div>
          ) : undefined
        }
      >
        {selectedComplaint && (
          <div className="space-y-6">
            <DetailsDrawer.Hero
              label={`${selectedComplaint.job_date}${selectedComplaint.start_time ? ` · ${selectedComplaint.start_time}` : ''}`}
              value={selectedComplaint.category || 'Service job'}
              badge={
                <StatusBadge
                  label={selectedComplaint.status === 'open' ? 'Open' : 'Settled'}
                  variant={selectedComplaint.status === 'open' ? 'warning' : 'success'}
                  dot
                  pulseDot={selectedComplaint.status === 'open'}
                  shape="pill"
                  uppercase={false}
                />
              }
            />

            <DetailsDrawer.Section title="Reported Issue">
              <div className="p-4 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/70 dark:border-rose-900/40 text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                {selectedComplaint.reason}
              </div>
            </DetailsDrawer.Section>

            <DetailsDrawer.Section title="Parties Involved">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1">
                    <User className="w-3 h-3" /> Client
                  </span>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {selectedComplaint.customer?.full_name || '—'}
                  </p>
                  <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    {selectedComplaint.customer?.phone || '—'}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1">
                    <UserCheck className="w-3 h-3" /> Talent
                  </span>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {selectedComplaint.provider?.full_name || '—'}
                  </p>
                  <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    {selectedComplaint.provider?.phone || '—'}
                  </p>
                  {selectedComplaint.provider?.id && (
                    <button
                      type="button"
                      onClick={() => navigate(`/providers/${selectedComplaint.provider!.id}`)}
                      className="inline-flex items-center gap-1 pt-1 text-[11px] font-semibold text-[#38B449] dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      <span>View Talent &amp; Cases</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </DetailsDrawer.Section>

            <DetailsDrawer.Section title="Job & Timeline">
              <DetailsDrawer.Row
                icon={Briefcase}
                label="Booking ID"
                value={selectedComplaint.booking_id}
                mono
              />
              <DetailsDrawer.Row
                icon={Clock}
                label="Job Completed (End Code)"
                value={
                  selectedComplaint.completed_at
                    ? formatDateTime(selectedComplaint.completed_at)
                    : '—'
                }
              />
              <DetailsDrawer.Row
                icon={CheckCircle2}
                label="Client Confirmed At"
                value={
                  selectedComplaint.confirmed_at
                    ? formatDateTime(selectedComplaint.confirmed_at)
                    : 'Not confirmed'
                }
              />
              <DetailsDrawer.Row
                icon={Calendar}
                label="Complaint Reported At"
                value={formatDateTime(selectedComplaint.created_at)}
              />
            </DetailsDrawer.Section>

            {selectedComplaint.status === 'settled' && (
              <DetailsDrawer.Section title="Settlement Decision">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">
                      Responsible
                    </span>
                    <span
                      className={`font-bold px-2.5 py-0.5 rounded-full border ${
                        selectedComplaint.responsible === 'provider'
                          ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/50'
                          : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50'
                      }`}
                    >
                      {selectedComplaint.responsible
                        ? RESPONSIBLE_LABELS[selectedComplaint.responsible]
                        : '—'}
                    </span>
                  </div>

                  {selectedComplaint.responsible === 'provider' && (
                    <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                      Job excluded from Talent level &amp; payout; poor-workmanship case recorded automatically.
                    </p>
                  )}

                  {selectedComplaint.settlement_note && (
                    <div className="p-3 rounded-lg bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/60 text-slate-700 dark:text-slate-200 leading-relaxed">
                      {selectedComplaint.settlement_note}
                    </div>
                  )}

                  <div className="text-[11px] text-slate-400 dark:text-slate-500 flex flex-wrap items-center justify-between gap-2">
                    <span>Settled by {selectedComplaint.settled_by?.full_name || 'Admin'}</span>
                    <span>
                      {selectedComplaint.settled_at
                        ? formatDateTime(selectedComplaint.settled_at)
                        : ''}
                    </span>
                  </div>
                </div>
              </DetailsDrawer.Section>
            )}
          </div>
        )}
      </DetailsDrawer>

      {/* Settle Complaint Dialog */}
      <AnimatePresence>
        {settlingComplaint && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={closeSettleModal}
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
                  <div className="w-9 h-9 rounded-xl bg-[#EAF7EC] dark:bg-emerald-950/40 text-[#38B449] dark:text-emerald-400 border border-[#38B449]/20 dark:border-emerald-800/40 flex items-center justify-center shrink-0">
                    <Scale className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      Settle Customer Complaint
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {settlingComplaint.category} · {settlingComplaint.provider?.full_name || 'Talent'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeSettleModal}
                  disabled={settleMutation.isPending}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors cursor-pointer disabled:opacity-50"
                  aria-label="Close modal"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              <form onSubmit={handleSettleSubmit} className="p-6 space-y-5">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Complaint reason
                  </span>
                  <p className="text-slate-800 dark:text-slate-100">{settlingComplaint.reason}</p>
                </div>

                {modalError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 flex items-start gap-2 text-rose-700 dark:text-rose-300 text-xs font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                    <span>{modalError}</span>
                  </div>
                )}

                <fieldset className="space-y-2.5">
                  <legend className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                    Who is responsible? <span className="text-rose-500">*</span>
                  </legend>

                  <div className="space-y-2">
                    {RESPONSIBLE_OPTIONS.map((option) => {
                      const isSelected = responsible === option.value;
                      return (
                        <label
                          key={option.value}
                          className={`block p-3.5 rounded-xl border cursor-pointer transition-all ${
                            isSelected
                              ? option.value === 'provider'
                                ? 'border-rose-400 dark:border-rose-700 bg-rose-50/50 dark:bg-rose-950/25 ring-1 ring-rose-500/20'
                                : 'border-[#38B449] dark:border-emerald-600 bg-emerald-50/40 dark:bg-emerald-950/20 ring-1 ring-[#38B449]/20'
                              : 'border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <input
                              type="radio"
                              name="complaint-responsible"
                              value={option.value}
                              checked={isSelected}
                              disabled={settleMutation.isPending}
                              onChange={() => {
                                setResponsible(option.value);
                                if (modalError) setModalError(null);
                              }}
                              className="mt-0.5 h-4 w-4 text-[#38B449] focus:ring-[#38B449] border-slate-300 dark:border-slate-600"
                            />
                            <div className="min-w-0 flex-1 space-y-1">
                              <span className="text-xs font-bold text-slate-900 dark:text-white block">
                                {option.label}
                              </span>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                                {option.description}
                              </p>
                              {option.warning && (
                                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400 pt-0.5">
                                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                  <span>{option.warning}</span>
                                </p>
                              )}
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="complaint-settlement-note"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Settlement note <span className="text-rose-500">*</span>
                    </label>
                    <span
                      className={`text-[11px] font-medium tabular-nums ${
                        noteLength > 1000 || (noteLength > 0 && noteLength < 3)
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {noteLength} / 1000
                    </span>
                  </div>
                  <textarea
                    id="complaint-settlement-note"
                    rows={3}
                    maxLength={1020}
                    disabled={settleMutation.isPending}
                    value={settlementNote}
                    onChange={(e) => {
                      setSettlementNote(e.target.value);
                      if (modalError) setModalError(null);
                    }}
                    placeholder="e.g. Photos confirm the joint was not sealed"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#38B449]/25 focus:border-[#38B449] resize-none"
                  />
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">
                    Required (3–1,000 characters, back office only). Sends push notifications to the Talent and client.
                  </p>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    disabled={settleMutation.isPending}
                    onClick={closeSettleModal}
                    className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/70 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!isNoteValid || settleMutation.isPending}
                    className={`px-5 py-2 text-xs font-bold text-white rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      responsible === 'provider'
                        ? 'bg-rose-600 hover:bg-rose-700'
                        : 'bg-brand-gradient hover:opacity-95'
                    }`}
                  >
                    {settleMutation.isPending ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    <span>Confirm Settlement</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
