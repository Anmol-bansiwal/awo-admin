import React from 'react';
import { Award, Crown, ShieldCheck } from 'lucide-react';
import type { ProviderLevel, ProviderStatus as ProviderStatusType } from '../providers.types';
import { StatusBadge, type StatusBadgeVariant } from '../../../components/StatusBadge';
import { useTranslation, type TranslationKey } from '../../../i18n';

const LEVEL_BADGE_CONFIG: Record<
  ProviderLevel,
  {
    labelKey: TranslationKey;
    variant: StatusBadgeVariant;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  verified: {
    labelKey: 'providers.levels.verified',
    variant: 'sky',
    Icon: ShieldCheck,
  },
  confirmed: {
    labelKey: 'providers.levels.confirmed',
    variant: 'indigo',
    Icon: Award,
  },
  expert: {
    labelKey: 'providers.levels.expert',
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
  const { t } = useTranslation();
  const upper = (status || '').toString().toUpperCase();
  const isApproved = upper === 'ACTIVE';
  const isPending = upper === 'PENDING';
  const isSuspended = upper === 'SUSPENDED';

  const variant: StatusBadgeVariant = isApproved
    ? 'success'
    : isPending
      ? 'warning'
      : 'danger';

  const label = isApproved
    ? t('providers.status.active')
    : isPending
      ? t('providers.status.pending')
      : isSuspended
        ? t('providers.status.suspended')
        : status;

  return (
    <StatusBadge
      label={label}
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
  const { t } = useTranslation();
  if (!kycStatus) {
    return (
      <span className={`inline-flex items-center text-xs text-slate-400 dark:text-slate-500 font-medium ${className}`}>
        —
      </span>
    );
  }

  const normalized = kycStatus.trim().toLowerCase();

  let variant: StatusBadgeVariant = 'neutral';
  let label = t('providers.kycStatus.prefix', { status: kycStatus });

  // Requirement: Show a "Needs review" badge when kyc_status is in_review or pending_admin_approval
  if (normalized === 'in_review' || normalized === 'pending_admin_approval') {
    variant = 'warning';
    label = t('providers.kycStatus.needsReview');
  } else if (normalized === 'approved' || normalized === 'verified') {
    variant = 'success';
    label = t('providers.kycStatus.approved');
  } else if (normalized === 'rejected') {
    variant = 'danger';
    label = t('providers.kycStatus.rejected');
  } else if (normalized === 'declined') {
    variant = 'danger';
    label = t('providers.kycStatus.declined');
  } else if (normalized === 'in_progress') {
    variant = 'neutral';
    label = t('providers.kycStatus.inProgress');
  } else if (normalized === 'pending') {
    variant = 'neutral';
    label = t('providers.kycStatus.pending');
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
  const { t } = useTranslation();
  if (!level || !LEVEL_BADGE_CONFIG[level]) {
    return (
      <span
        className={`inline-flex items-center text-xs text-slate-400 dark:text-slate-500 font-medium ${className}`}
      >
        —
      </span>
    );
  }

  const { labelKey, variant, Icon } = LEVEL_BADGE_CONFIG[level];
  const iconSize = size === 'sm' ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0';

  return (
    <StatusBadge
      label={t(labelKey)}
      variant={variant}
      icon={<Icon className={iconSize} />}
      shape="pill"
      size={size}
      uppercase={false}
      className={className}
    />
  );
};
