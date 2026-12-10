import React from 'react';
import { Award, Crown, ShieldCheck } from 'lucide-react';
import type { ProviderLevel, ProviderStatus as ProviderStatusType } from '../providers.types';
import { StatusBadge, type StatusBadgeVariant } from '../../../components/StatusBadge';

const LEVEL_BADGE_CONFIG: Record<
  ProviderLevel,
  {
    label: string;
    variant: StatusBadgeVariant;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  verified: {
    label: 'Verified',
    variant: 'sky',
    Icon: ShieldCheck,
  },
  confirmed: {
    label: 'Confirmed',
    variant: 'indigo',
    Icon: Award,
  },
  expert: {
    label: 'Expert',
    variant: 'purple',
    Icon: Crown,
  },
};

interface ProviderStatusProps {
  status: ProviderStatusType | string;
  className?: string;
}

/** Renders the provider's account status badge (`ACTIVE`, `PENDING`, or `SUSPENDED`). */
export const ProviderStatusBadge: React.FC<ProviderStatusProps> = ({ status, className = '' }) => {
  const upper = (status || '').toString().toUpperCase();
  const isApproved = upper === 'ACTIVE';
  const isPending = upper === 'PENDING';

  const variant: StatusBadgeVariant = isApproved
    ? 'success'
    : isPending
      ? 'warning'
      : 'danger';

  return (
    <StatusBadge
      label={status}
      variant={variant}
      className={className}
    />
  );
};

/** Renders a normalized badge for the provider's Didit/admin KYC verification state. */
export const ProviderKycStatusBadge: React.FC<{
  kycStatus?: string | null;
  className?: string;
}> = ({ kycStatus, className = '' }) => {
  if (!kycStatus) {
    return (
      <span className={`inline-flex items-center text-xs text-slate-400 dark:text-slate-500 font-medium ${className}`}>
        —
      </span>
    );
  }

  const normalized = kycStatus.trim().toLowerCase();

  let variant: StatusBadgeVariant = 'neutral';
  let label = `KYC ${kycStatus}`;

  // Requirement: Show a "Needs review" badge when kyc_status is in_review or pending_admin_approval
  if (normalized === 'in_review' || normalized === 'pending_admin_approval') {
    variant = 'warning';
    label = 'Needs review';
  } else if (normalized === 'approved' || normalized === 'verified') {
    variant = 'success';
    label = 'KYC Approved';
  } else if (normalized === 'rejected') {
    variant = 'danger';
    label = 'KYC Rejected';
  } else if (normalized === 'declined') {
    variant = 'danger';
    label = 'KYC Declined';
  } else if (normalized === 'in_progress') {
    variant = 'neutral';
    label = 'In Progress';
  } else if (normalized === 'pending') {
    variant = 'neutral';
    label = 'Pending';
  }

  return (
    <StatusBadge
      label={label}
      variant={variant}
      dot={true}
      shape="pill"
      uppercase={false}
      className={className}
    />
  );
};

/**
 * Renders the provider's Talent level badge (`Verified`, `Confirmed`, or `Expert`),
 * or `"—"` when `level` is null (KYC not yet approved).
 */
export const ProviderLevelBadge: React.FC<{
  level?: ProviderLevel | null;
  size?: 'sm' | 'md';
  className?: string;
}> = ({ level, size = 'sm', className = '' }) => {
  if (!level || !LEVEL_BADGE_CONFIG[level]) {
    return (
      <span
        className={`inline-flex items-center text-xs text-slate-400 dark:text-slate-500 font-medium ${className}`}
      >
        —
      </span>
    );
  }

  const { label, variant, Icon } = LEVEL_BADGE_CONFIG[level];
  const iconSize = size === 'sm' ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0';

  return (
    <StatusBadge
      label={label}
      variant={variant}
      icon={<Icon className={iconSize} />}
      shape="pill"
      size={size}
      uppercase={false}
      className={className}
    />
  );
};
