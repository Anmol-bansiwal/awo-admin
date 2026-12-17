import React from 'react';
import { CheckCircle2, Clock, AlertCircle, RotateCcw, ShieldCheck, MinusCircle } from 'lucide-react';
import { StatusBadge, type StatusBadgeVariant } from '../../../components/StatusBadge';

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

export const FinanceStatus: React.FC<{ status: string; size?: 'sm' | 'md' }> = ({
  status,
  size = 'sm',
}) => {
  const { variant, Icon } = STYLES.find((style) => style.statuses.includes(status)) ?? OTHER;
  return (
    <StatusBadge
      label={status.replace(/_/g, ' ')}
      variant={variant}
      icon={<Icon className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />}
      shape="rounded"
      size={size}
      uppercase
    />
  );
};
