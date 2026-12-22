import { Eye, MessageSquareWarning, Scale, RotateCcw, Flame } from 'lucide-react';
import { DataTable, type ColumnDef } from '../../../components/DataTable';
import type {
  ComplaintCase,
  CustomerComplaint,
  ProviderDispute,
  RefundRequestCase,
  EscalationCase,
} from '../complaints.types';
import { ComplaintStatus, CasePriorityBadge } from './ComplaintStatus';
import { formatComplaintDate, formatMoney, formatComplaintType } from '../utils/complaintsFormatters';
import { useTranslation } from '../../../i18n';

export type CaseTableMode = 'complaints' | 'disputes' | 'refund-requests' | 'escalations';

export interface CaseTableProps<T extends ComplaintCase = ComplaintCase> {
  mode: CaseTableMode;
  items: T[];
  onViewDetails: (item: T) => void;
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  pagination?: {
    currentPage: number;
    pageSize: number;
    totalItems: number;
    onPageChange: (page: number) => void;
  };
}

/**
 * Mode-driven case table shared by Complaints, Disputes, Refund Requests, and Escalations.
 * Adjusts columns, icons, and empty-state copy based on `mode`.
 */
export function CaseTable<T extends ComplaintCase>({
  mode,
  items,
  onViewDetails,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  pagination,
}: CaseTableProps<T>) {
  const { t } = useTranslation();

  const translateType = (type?: string | null) => {
    const upper = (type || '').toUpperCase();
    if (
      upper === 'CUSTOMER_COMPLAINT' ||
      upper === 'PROVIDER_DISPUTE' ||
      upper === 'REFUND_REQUEST' ||
      upper === 'ESCALATION'
    ) {
      return t(`complaints.types.${upper}`);
    }
    return formatComplaintType(type ?? undefined);
  };

  const getModeConfig = () => {
    switch (mode) {
      case 'complaints':
        return {
          itemName: t('complaints.table.modes.complaints.itemName'),
          emptyTitle: t('complaints.table.modes.complaints.emptyTitle'),
          emptyMessage: t('complaints.table.modes.complaints.emptyMessage'),
          icon: <MessageSquareWarning className="w-4 h-4" />,
          emptyIcon: <MessageSquareWarning className="w-7 h-7" />,
          iconBg: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-100 dark:border-rose-900/40',
        };
      case 'disputes':
        return {
          itemName: t('complaints.table.modes.disputes.itemName'),
          emptyTitle: t('complaints.table.modes.disputes.emptyTitle'),
          emptyMessage: t('complaints.table.modes.disputes.emptyMessage'),
          icon: <Scale className="w-4 h-4" />,
          emptyIcon: <Scale className="w-7 h-7" />,
          iconBg: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-900/40',
        };
      case 'refund-requests':
        return {
          itemName: t('complaints.table.modes.refund-requests.itemName'),
          emptyTitle: t('complaints.table.modes.refund-requests.emptyTitle'),
          emptyMessage: t('complaints.table.modes.refund-requests.emptyMessage'),
          icon: <RotateCcw className="w-4 h-4" />,
          emptyIcon: <RotateCcw className="w-7 h-7" />,
          iconBg: 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-900/40',
        };
      case 'escalations':
        return {
          itemName: t('complaints.table.modes.escalations.itemName'),
          emptyTitle: t('complaints.table.modes.escalations.emptyTitle'),
          emptyMessage: t('complaints.table.modes.escalations.emptyMessage'),
          icon: <Flame className="w-4 h-4" />,
          emptyIcon: <Flame className="w-7 h-7" />,
          iconBg: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200/80 dark:border-rose-900/40',
        };
    }
  };

  const config = getModeConfig();

  const columns: ColumnDef<T>[] = [
    {
      key: 'case_number',
      header:
        mode === 'disputes'
          ? t('complaints.table.headers.disputeId')
          : mode === 'refund-requests'
            ? t('complaints.table.headers.requestId')
            : mode === 'escalations'
              ? t('complaints.table.headers.escalationId')
              : t('complaints.table.headers.caseId'),
      render: (item) => (
        <div className="flex items-center space-x-2.5">
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${config.iconBg}`}>
            {config.icon}
          </div>
          <div className="min-w-0">
            <span className="font-bold text-slate-900 dark:text-white font-mono block truncate group-hover:text-[#38B449] dark:group-hover:text-emerald-400 transition-colors">
              {item.case_number}
            </span>
            {item.category ? (
              <span className="text-[11px] text-slate-400 dark:text-slate-500 block truncate">
                {item.category}
              </span>
            ) : item.type === 'ESCALATION' && (item as any).source_type ? (
              <span className="text-[11px] text-slate-400 dark:text-slate-500 block truncate">
                {t('complaints.table.originPrefix', {
                  type: translateType((item as any).source_type),
                })}
              </span>
            ) : null}
          </div>
        </div>
      ),
    },
  ];

  if (mode === 'disputes') {
    columns.push(
      {
        key: 'provider',
        header: t('complaints.table.headers.provider'),
        render: (item) => (
          <div>
            <span className="font-semibold text-slate-900 dark:text-white block truncate">
              {item.provider?.full_name ||
                item.provider?.name ||
                (item.provider_id
                  ? t('complaints.table.providerFallback', { id: item.provider_id.slice(0, 8) })
                  : '—')}
            </span>
            {item.provider?.email && (
              <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate block">
                {item.provider.email}
              </span>
            )}
          </div>
        ),
      },
      {
        key: 'customer',
        header: t('complaints.table.headers.customer'),
        render: (item) => (
          <div>
            <span className="font-medium text-slate-800 dark:text-slate-200 block truncate">
              {item.customer?.full_name ||
                item.customer?.name ||
                (item.customer_id
                  ? t('complaints.table.customerFallback', { id: item.customer_id.slice(0, 8) })
                  : '—')}
            </span>
            {item.customer?.email && (
              <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate block">
                {item.customer.email}
              </span>
            )}
          </div>
        ),
      }
    );
  } else if (mode === 'escalations') {
    columns.push({
      key: 'participants',
      header: t('complaints.table.headers.participants'),
      render: (item) => {
        const customerName = item.customer?.full_name || item.customer?.name;
        const providerName = item.provider?.full_name || item.provider?.name;
        return (
          <div className="space-y-0.5">
            {customerName && (
              <span className="text-xs font-semibold text-slate-900 dark:text-white block truncate">
                {t('complaints.table.custPrefix', { name: customerName })}
              </span>
            )}
            {providerName && (
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                {t('complaints.table.provPrefix', { name: providerName })}
              </span>
            )}
            {!customerName && !providerName && <span className="text-slate-400 text-xs">—</span>}
          </div>
        );
      },
    });
  } else {
    columns.push({
      key: 'customer',
      header: t('complaints.table.headers.customer'),
      render: (item) => (
        <div>
          <span className="font-semibold text-slate-900 dark:text-white block truncate">
            {item.customer?.full_name ||
              item.customer?.name ||
              (item.customer_id
                ? t('complaints.table.customerFallback', { id: item.customer_id.slice(0, 8) })
                : '—')}
          </span>
          {item.customer?.email && (
            <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate block">
              {item.customer.email}
            </span>
          )}
        </div>
      ),
    });
  }

  columns.push({
    key: 'booking',
    header: t('complaints.table.headers.booking'),
    render: (item) => (
      <div>
        <span className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-200 block truncate">
          {item.booking_code || (item.booking_id ? `#${item.booking_id.slice(0, 8)}` : '—')}
        </span>
        {item.service_title && (
          <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate block max-w-[170px]">
            {item.service_title}
          </span>
        )}
      </div>
    ),
  });

  if (mode === 'disputes') {
    columns.push({
      key: 'amount',
      header: t('complaints.table.headers.amount'),
      render: (item) => (
        <span className="font-bold text-slate-900 dark:text-white text-sm">
          {formatMoney(item.disputed_amount, item.currency)}
        </span>
      ),
    });
  } else if (mode === 'refund-requests') {
    columns.push({
      key: 'amount',
      header: t('complaints.table.headers.requestedAmount'),
      render: (item) => (
        <span className="font-bold text-slate-900 dark:text-white text-sm">
          {formatMoney(item.requested_refund_amount ?? item.disputed_amount, item.currency)}
        </span>
      ),
    });
  }

  columns.push({
    key: 'subject',
    header:
      mode === 'refund-requests'
        ? t('complaints.table.headers.reasonClaim')
        : mode === 'disputes'
          ? t('complaints.table.headers.disputeSummary')
          : t('complaints.table.headers.subject'),
    render: (item) => {
      const mainText = (item as any).refund_reason || item.subject;
      const subText = (item as any).escalation_reason
        ? t('complaints.table.reasonPrefix', { reason: (item as any).escalation_reason })
        : item.description;
      return (
        <div className="max-w-[220px]">
          <span className="font-medium text-slate-800 dark:text-slate-200 text-xs block truncate" title={mainText}>
            {mainText}
          </span>
          <span className={`text-[11px] block truncate ${(item as any).escalation_reason ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400 dark:text-slate-500'}`} title={subText}>
            {subText}
          </span>
        </div>
      );
    },
  });

  if (mode === 'complaints' || mode === 'escalations') {
    columns.push({
      key: 'priority',
      header: t('complaints.table.headers.priority'),
      render: (item) => <CasePriorityBadge priority={item.priority} />,
    });
  }

  columns.push(
    {
      key: 'status',
      header: t('complaints.table.headers.status'),
      render: (item) => <ComplaintStatus status={item.status} />,
    },
    {
      key: 'created_at',
      header:
        mode === 'refund-requests'
          ? t('complaints.table.headers.requestedDate')
          : mode === 'escalations'
            ? t('complaints.table.headers.escalatedDate')
            : t('complaints.table.headers.date'),
      className: 'whitespace-nowrap text-slate-500 dark:text-slate-400',
      render: (item) => formatComplaintDate(item.created_at),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (item) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onViewDetails(item);
          }}
          className="p-1.5 rounded-lg text-slate-400 hover:text-[#38B449] dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
          title={t('complaints.table.reviewCaseTitle')}
        >
          <Eye className="w-4 h-4" />
        </button>
      ),
    }
  );

  return (
    <DataTable<T>
      data={items}
      columns={columns}
      keyExtractor={(item) => item.id}
      onRowClick={onViewDetails}
      isLoading={isLoading}
      loadingMessage={t('complaints.table.loadingItems', { items: config.itemName })}
      isError={isError}
      errorMessage={errorMessage}
      onRetry={onRetry}
      emptyTitle={config.emptyTitle}
      emptyMessage={config.emptyMessage}
      emptyIcon={config.emptyIcon}
      pagination={
        pagination
          ? {
            ...pagination,
            itemName: config.itemName,
          }
          : undefined
      }
    />
  );
}

export const ComplaintTable = (props: Omit<CaseTableProps<CustomerComplaint>, 'mode' | 'items'> & { complaints: CustomerComplaint[] }) => (
  <CaseTable<CustomerComplaint> {...props} mode="complaints" items={props.complaints} />
);

export const DisputeTable = (props: Omit<CaseTableProps<ProviderDispute>, 'mode' | 'items'> & { disputes: ProviderDispute[] }) => (
  <CaseTable<ProviderDispute> {...props} mode="disputes" items={props.disputes} />
);

export const RefundRequestTable = (props: Omit<CaseTableProps<RefundRequestCase>, 'mode' | 'items'> & { refundRequests: RefundRequestCase[] }) => (
  <CaseTable<RefundRequestCase> {...props} mode="refund-requests" items={props.refundRequests} />
);

export const EscalationTable = (props: Omit<CaseTableProps<EscalationCase>, 'mode' | 'items'> & { escalations: EscalationCase[] }) => (
  <CaseTable<EscalationCase> {...props} mode="escalations" items={props.escalations} />
);
