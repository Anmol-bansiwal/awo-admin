import React from 'react';
import { StatusBadge, type StatusBadgeVariant } from '../../../components/StatusBadge';
import type { CaseStatus, CasePriority } from '../complaints.types';
import { formatCaseStatus, formatCasePriority } from '../utils/complaintsFormatters';
import { useTranslation } from '../../../i18n';

const STATUS_CONFIG: Record<string, { variant: StatusBadgeVariant; pulseDot?: boolean }> = {
  OPEN: { variant: 'info' },
  UNDER_REVIEW: { variant: 'warning', pulseDot: true },
  RESOLVED: { variant: 'success' },
  REJECTED: { variant: 'neutral' },
  ESCALATED: { variant: 'danger', pulseDot: true },
};

const PRIORITY_VARIANT_MAP: Record<string, StatusBadgeVariant> = {
  LOW: 'neutral',
  MEDIUM: 'info',
  HIGH: 'warning',
  CRITICAL: 'danger',
};

interface ComplaintStatusProps {
  status?: CaseStatus | string | null;
  size?: 'sm' | 'md';
}

/** Status pill badge for complaint/dispute workflow states (`OPEN`, `UNDER_REVIEW`, etc.). */
export const ComplaintStatus: React.FC<ComplaintStatusProps> = ({ status, size = 'sm' }) => {
  const { t } = useTranslation();
  const upper = (status || '').toUpperCase();
  const config = STATUS_CONFIG[upper] || { variant: 'neutral' };
  const label = !status
    ? t('complaints.statuses.unknown')
    : upper in STATUS_CONFIG
      ? t(`complaints.statuses.${upper as keyof typeof STATUS_CONFIG & ('OPEN' | 'UNDER_REVIEW' | 'RESOLVED' | 'REJECTED' | 'ESCALATED')}`)
      : formatCaseStatus(status as CaseStatus);

  return (
    <StatusBadge
      label={label}
      variant={config.variant}
      dot
      pulseDot={config.pulseDot}
      shape="pill"
      size={size}
      uppercase={false}
    />
  );
};

interface CasePriorityBadgeProps {
  priority?: CasePriority | string | null;
  size?: 'sm' | 'md';
}

/** Priority severity badge (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`). */
export const CasePriorityBadge: React.FC<CasePriorityBadgeProps> = ({ priority, size = 'sm' }) => {
  const { t } = useTranslation();
  const upper = (priority || '').toUpperCase();
  const variant = PRIORITY_VARIANT_MAP[upper] || 'info';
  const label = !priority
    ? t('complaints.priorities.MEDIUM')
    : upper in PRIORITY_VARIANT_MAP
      ? t(`complaints.priorities.${upper as 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'}`)
      : formatCasePriority(priority as CasePriority);

  return (
    <StatusBadge
      label={label}
      variant={variant}
      shape="rounded"
      size={size}
      uppercase={false}
    />
  );
};
