import React from 'react';
import { CheckCircle2, Clock, AlertCircle, RotateCcw, ShieldCheck, MinusCircle } from 'lucide-react';
import { StatusBadge, type StatusBadgeVariant } from '../../../components/StatusBadge';
import { useTranslation } from '../../../i18n';

const STYLES: { variant: StatusBadgeVariant; Icon: React.ElementType; statuses: string[] }[] = [
  {
    variant: 'success',
    Icon: CheckCircle2,
    statuses: ['released', 'completed', 'paid', 'approved', 'settled', 'succeeded', 'resolved'],
  },
  { variant: 'danger', Icon: AlertCircle, statuses: ['failed', 'rejected', 'blocked', 'to_decide'] },
  { variant: 'info', Icon: RotateCcw, statuses: ['refund_pending', 'refunded', 'processing', 'unknown'] },
  { variant: 'indigo', Icon: ShieldCheck, statuses: ['held'] },
  {
    variant: 'warning',
    Icon: Clock,
    statuses: ['created', 'pending', 'scheduled', 'awaiting_approval', 'waiting', 'open'],
  },
];
const OTHER = { variant: 'neutral' as const, Icon: MinusCircle };

const KNOWN_STATUSES = new Set([
  'created', 'pending', 'held', 'released', 'refund_pending', 'refunded', 'expired',
  'cancelled', 'scheduled', 'blocked', 'processing', 'paid', 'failed', 'approved',
  'rejected', 'replaced', 'open', 'settled', 'waived', 'awaiting_approval', 'completed',
  'to_decide', 'waiting', 'resolved', 'succeeded', 'unknown',
]);

export const FinanceStatus: React.FC<{ status: string; size?: 'sm' | 'md' }> = ({
  status,
  size = 'sm',
}) => {
  const { t } = useTranslation();
  const { variant, Icon } = STYLES.find((style) => style.statuses.includes(status)) ?? OTHER;
  const label = KNOWN_STATUSES.has(status)
    ? t(`finance.statuses.${status as 'created'}`)
    : status.replace(/_/g, ' ');
  return (
    <StatusBadge
      label={label}
      variant={variant}
      icon={<Icon className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />}
      shape="rounded"
      size={size}
      uppercase
    />
  );
};
