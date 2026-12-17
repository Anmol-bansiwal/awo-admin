/** Shapes returned by the backend payment API. Amounts are whole francs (XOF). */

export interface Paginated<T> {
  data: T[];
  metadata: { page: number; page_size: number; total: number };
}

export interface Person {
  id: string;
  full_name: string;
  phone: string;
}

export interface AdminRef {
  id: string;
  full_name: string;
}

export interface MobileMoneyAccount {
  operator: string;
  phone: string;
}

export interface Payment {
  id: string;
  booking_id: string;
  customer: Person;
  provider: Person;
  status: string;
  amount: number;
  provider_level: string;
  commission_percent: number;
  commission_amount: number;
  provider_amount: number;
  kene_amount: number;
  top_up_amount: number;
  collection_fee: number | null;
  operator: string | null;
  payable_until: string;
  held_at: string | null;
  hold_until: string | null;
  released_at: string | null;
  created_at: string;
}

export interface PaymentDetails extends Payment {
  attempts: {
    id: string;
    reference: string;
    operator: string;
    status: string;
    failure_reason: string | null;
    created_at: string;
  }[];
  refunds: { id: string; reason: string; status: string; amount: number; created_at: string }[];
}

export type SummaryPeriod = 'day' | 'week' | 'month' | 'year';

export interface PaymentTotals {
  collected: number;
  commission: number;
  refunded: number;
  paid_out: number;
}

export interface PaymentSummary {
  held_now: number;
  refund_pending_now: number;
  totals: PaymentTotals;
  periods: (PaymentTotals & { start: string })[];
}

export interface Payout {
  id: string;
  booking_id: string;
  provider: Person;
  status: string;
  blocked_reason: string | null;
  amount: number;
  deductions_amount: number;
  net_amount: number;
  account: MobileMoneyAccount | null;
  problem: string | null;
  transfer_fee: number | null;
  due_at: string | null;
  paid_at: string | null;
  decided_by: AdminRef | null;
  decided_at: string | null;
  created_at: string;
}

export interface Refund {
  id: string;
  booking_id: string;
  customer: Person;
  reason: string;
  method: 'jeko' | 'transfer';
  status: string;
  paid_amount: number;
  amount: number;
  penalty_amount: number;
  fee_amount: number;
  fee_paid_by: string;
  returned_amount: number | null;
  missing_amount: number;
  problem: string | null;
  account: MobileMoneyAccount | null;
  decided_by: AdminRef | null;
  decided_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface PayoutAccount {
  id: string;
  provider: Person;
  operator: string;
  phone: string;
  holder_name: string;
  status: string;
  rejection_reason: string | null;
  decided_by: AdminRef | null;
  decided_at: string | null;
  created_at: string;
}

export interface Deduction {
  id: string;
  booking_id: string;
  provider: Person & { jobs_paused: boolean };
  reason: string;
  status: string;
  amount: number;
  withheld_amount: number;
  note: string | null;
  created_at: string;
}

export interface JobStopResult {
  outcome: string;
  refund_amount: number;
  provider_amount: number;
  penalty_amount: number;
  fee_amount: number;
  commission_amount: number;
}

export interface JobStop {
  id: string;
  booking_id: string;
  category: string;
  date: string;
  customer: Person;
  provider: Person;
  kind: string;
  reported_by: string;
  reason: string | null;
  status: string;
  paid_amount: number;
  minutes_done: number;
  planned_minutes: number;
  photo_urls: string[];
  distance_meters: number | null;
  answer_until: string;
  decide_by: string | null;
  is_late: boolean;
  answer_note: string | null;
  options: JobStopResult[];
  result: JobStopResult | null;
  decided_by: AdminRef | null;
  decision_note: string | null;
  created_at: string;
  settled_at: string | null;
}

export interface Receipt {
  number: string;
  issued_at: string;
  booking_id: string;
  customer_name: string;
  service: string;
  job_date: string;
  amount: number;
  refunded_amount: number;
  payment_method: string;
  payment_reference: string | null;
}

export interface PaymentAlert {
  id: string;
  booking_id: string;
  kind: string;
  detail: string;
  created_at: string;
  last_seen_at: string;
  resolved_at: string | null;
}

export interface Setting {
  key: string;
  group: string;
  label: string;
  description: string;
  value: number;
  min: number;
  max: number;
  decimals: number;
  updated_at: string | null;
  updated_by: AdminRef | null;
}
