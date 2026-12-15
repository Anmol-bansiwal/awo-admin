import type { UserListItem } from '../../components/UserTable.types';

/** Account lifecycle status for a service provider. */
export type ProviderStatus = 'active' | 'suspended' | 'pending' | 'ACTIVE' | 'SUSPENDED' | 'PENDING';

/** Didit & admin review verification states for provider KYC. */
export type KycStatus =
  | 'pending'
  | 'in_progress'
  | 'in_review'
  | 'pending_admin_approval'
  | 'approved'
  | 'declined'
  | 'rejected'
  | string;

export type KycRejectionReasonCode =
  | 'id_unclear'
  | 'selfie_mismatch'
  | 'name_mismatch'
  | 'document_not_accepted'
  | 'unable_to_verify'
  | 'other';

export interface KycRejectPayload {
  reason_code: KycRejectionReasonCode;
  note?: string;
}

export interface KycRejectionReasonOption {
  code: KycRejectionReasonCode;
  label: string;
  userMessage: string;
}

/** Predefined KYC rejection reasons mapping internal codes to provider-facing messages. */
export const KYC_REJECTION_REASONS: KycRejectionReasonOption[] = [
  {
    code: 'id_unclear',
    label: 'ID photo unclear',
    userMessage: "Your ID photo wasn't clear enough.",
  },
  {
    code: 'selfie_mismatch',
    label: 'Selfie doesn’t match ID',
    userMessage: "Your selfie didn't match your ID photo.",
  },
  {
    code: 'name_mismatch',
    label: 'Name doesn’t match profile',
    userMessage: 'The name on your ID doesn’t match your AWO profile.',
  },
  {
    code: 'document_not_accepted',
    label: 'Document not accepted',
    userMessage: 'This document isn’t accepted.',
  },
  {
    code: 'unable_to_verify',
    label: 'Unable to verify / suspected fraud',
    userMessage: 'We couldn’t verify your identity.',
  },
  {
    code: 'other',
    label: 'Other (write a note)',
    userMessage: 'Your verification wasn’t accepted. Contact support for details.',
  },
];

export interface KycWarning {
  feature?: string;
  risk?: string;
  severity: 'error' | 'warning' | 'information' | string;
  short_description: string;
  long_description: string;
}

export interface KycScores {
  face_match?: number | null;
  liveness?: number | null;
}

export interface KycIdDocument {
  full_name?: string | null;
  date_of_birth?: string | null;
  document_type?: string | null;
  document_number?: string | null;
  nationality?: string | null;
  issuing_country?: string | null;
  expiration_date?: string | null;
  name_matches_profile?: boolean | null;
}

export interface KycIpInfo {
  country?: string | null;
  is_vpn_or_tor?: boolean;
  is_data_center?: boolean;
  platform?: string | null;
}

export interface KycImages {
  id_front?: string | null;
  id_back?: string | null;
  id_portrait?: string | null;
  selfie?: string | null;
}

export interface KycSessionSummary {
  session_id: string;
  status: string;
  created_at: string;
  updated_at: string;
  warnings?: KycWarning[];
  scores?: KycScores;
  id_document?: KycIdDocument | null;
  ip?: KycIpInfo | null;
  images?: KycImages | null;
  images_available?: boolean;
}

export interface KycDecision {
  action: 'approved' | 'rejected' | string;
  by?: {
    id: string;
    name: string;
  } | null;
  at?: string | null;
  rejection?: {
    code: string;
    message: string;
    note?: string;
  } | null;
}

export interface ProviderKycData {
  kyc_status: KycStatus;
  attempts_used: number;
  max_attempts: number;
  decision: KycDecision | null;
  latest_session: KycSessionSummary | null;
  history?: {
    session_id: string;
    status: string;
    created_at: string;
    updated_at: string;
  }[];
}

export interface ProviderKycDetailResponse {
  data: ProviderKycData;
}

export interface IdentityType {
  id: string;
  slug: string;
  name: string;
}

export interface ProviderProfile {
  identity_type?: IdentityType | null;
  identity_front_url?: string | null;
  identity_back_url?: string | null;
  address_proof_url?: string | null;
  category_ids?: string[];
  skills?: string[];
  bio?: string | null;
  years_experience?: string | null;
  hourly_rate?: number | string | null;
  regular_clients?: string | null;
  certification_status?: string | null;
  accepting_requests?: boolean;
  kyc_status?: KycStatus | null;
  kyc_attempts?: number;
  level?: ProviderLevel | null;
}

export type ProviderLevel = 'verified' | 'confirmed' | 'expert';

export type ProposalDirection = 'promotion' | 'demotion' | 'alert';

export type ProposalRule = 'promotion_thresholds' | 'poor_workmanship';

export type LevelHistoryReason = 'kyc_approval' | 'promotion' | 'demotion' | 'backfill';

export interface ApprovedCategorySummary {
  id: string;
  name: string;
}

export interface ProviderClassification {
  approved_category: ApprovedCategorySummary | null;
  years_in_trade: number | null;
  years_confirmed_at: string | null;
}

export interface LevelHistoryAdmin {
  id: string;
  full_name: string | null;
}

export interface LevelHistoryEntry {
  from_level: ProviderLevel | null;
  to_level: ProviderLevel;
  reason: LevelHistoryReason | string;
  note: string | null;
  admin: LevelHistoryAdmin | null;
  created_at: string;
}

export interface LevelProposal {
  id: string;
  provider_id: string;
  full_name: string | null;
  phone: string;
  avatar_url: string | null;
  direction: ProposalDirection;
  rule: ProposalRule | string;
  current_level: ProviderLevel;
  proposed_level: ProviderLevel;
  completed_jobs: number;
  avg_rating: number | null;
  review_count: number;
  workmanship_cases?: number | null;
  level_changed_at: string | null;
  created_at: string;
}

export interface LevelProposalsResponse {
  data: LevelProposal[];
}

export interface ApproveKycPayload {
  level?: ProviderLevel;
  category_id?: string;
  years_in_trade?: number;
}

export interface ChangeProviderLevelPayload {
  level: ProviderLevel;
  note: string;
}

export interface UpdateClassificationPayload {
  category_id?: string;
  years_in_trade?: number;
}

export interface ApproveProposalPayload {
  note?: string;
}

export interface RejectProposalPayload {
  reason: string;
}

export interface ResolveProposalPayload {
  note: string;
}

export interface ProposalSummaryItem {
  id: string;
  provider_id: string;
  direction: ProposalDirection;
  message: string;
  created_at: string;
}

export interface LevelProposalsSummary {
  total: number;
  promotions: number;
  demotions: number;
  alerts: number;
  items: ProposalSummaryItem[];
}

export type WorkmanshipCaseStatus = 'upheld' | 'cancelled';

export interface WorkmanshipCaseAdmin {
  id: string;
  full_name: string | null;
}

export interface WorkmanshipCase {
  id: string;
  booking_id: string;
  job_date: string;
  category: string;
  reason: string;
  status: WorkmanshipCaseStatus;
  counted: boolean;
  recorded_by: WorkmanshipCaseAdmin | null;
  created_at: string;
  cancelled_by: WorkmanshipCaseAdmin | null;
  cancelled_at: string | null;
  cancel_reason: string | null;
}

export interface WorkmanshipCasesData {
  counted_cases: number;
  demotion_threshold: number;
  counted_since: string | null;
  cases: WorkmanshipCase[];
}

export interface CreateWorkmanshipCasePayload {
  booking_id: string;
  reason: string;
}

export interface CancelWorkmanshipCasePayload {
  reason: string;
}

export interface ServiceArea {
  id: string;
  kind?: string;
  type?: string;
  label?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
}

export interface Provider extends UserListItem {
  kyc_status?: KycStatus | null;
  level?: ProviderLevel | null;
  classification?: ProviderClassification | null;
  level_history?: LevelHistoryEntry[];
  provider?: ProviderProfile | null;
  service_areas?: ServiceArea[];
  kyc_session?: {
    session_id: string;
    status: string;
    created_at: string;
    updated_at: string;
  } | null;
}

export interface ProviderPaginationMetadata {
  page: number;
  page_size: number;
  total: number;
}

export interface ProviderListResponse {
  data: Provider[];
  metadata: ProviderPaginationMetadata;
}

export interface ProviderDetailResponse {
  data: Provider;
}

/** Ordered list of Talent levels from lowest to highest. */
export const PROVIDER_LEVEL_OPTIONS: ReadonlyArray<{
  value: ProviderLevel;
  label: string;
  description: string;
}> = [
  {
    value: 'verified',
    label: 'Verified',
    description: 'Identity and practical test validated.',
  },
  {
    value: 'confirmed',
    label: 'Confirmed',
    description: '15+ completed jobs and 4.6+ rating, or verified experience.',
  },
  {
    value: 'expert',
    label: 'Expert',
    description: '50+ completed jobs and 4.8+ rating, or master experience.',
  },
];

const LEVEL_RANK: Record<ProviderLevel, number> = {
  verified: 1,
  confirmed: 2,
  expert: 3,
};

/** Returns numeric progression rank for a Talent level (1..3). */
export function getProviderLevelRank(level?: ProviderLevel | null): number {
  if (!level) return 0;
  return LEVEL_RANK[level] ?? 0;
}

/** Returns true when choosing `nextLevel` is strictly lower than `currentLevel`. */
export function isLevelDemotion(
  currentLevel?: ProviderLevel | null,
  nextLevel?: ProviderLevel | null
): boolean {
  if (!currentLevel || !nextLevel) return false;
  return getProviderLevelRank(nextLevel) < getProviderLevelRank(currentLevel);
}

/** Resolves a provider's level from top-level list/detail response or nested profile object. */
export function getEffectiveProviderLevel(provider?: Provider | null): ProviderLevel | null {
  if (!provider) return null;
  return provider.level ?? provider.provider?.level ?? null;
}

/** Resolves whether a provider's KYC is approved. */
export function isProviderKycApproved(provider?: Provider | null): boolean {
  if (!provider) return false;
  const raw = provider.kyc_status ?? provider.provider?.kyc_status ?? '';
  return raw.trim().toLowerCase() === 'approved';
}
