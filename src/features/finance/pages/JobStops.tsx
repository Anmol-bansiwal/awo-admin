import React from 'react';
import { DetailsDrawer } from '../../../components/DetailsDrawer';
import { formatCurrency, formatDate, formatDateTime } from '../../../utils/formatters';
import type { FinanceAction } from '../components/FinanceActionModal';
import { BookingLink, DetailNote, DetailRows } from '../components/FinanceDetails';
import { FinanceListPage } from '../components/FinanceListPage';
import { FinanceStatus } from '../components/FinanceStatus';
import { financeApi } from '../finance.api';
import type { JobStop, JobStopResult } from '../finance.types';
import { humanize } from '../utils/financeFormatters';
import { requireText } from '../utils/validation';
import {
  amountColumn,
  bookingColumn,
  dateColumn,
  personColumn,
  statusColumn,
  textColumn,
} from '../utils/columns';

const OUTCOME_LABELS: Record<string, string> = {
  client_absent: 'Customer was absent',
  client_stopped: 'Customer stopped the job',
  provider_stopped: 'Provider is responsible',
  full_refund: 'Full refund',
  paid_in_full: 'Pay in full',
};
const outcomeLabel = (outcome: string) => OUTCOME_LABELS[outcome] ?? humanize(outcome);

const resultRows = (result: JobStopResult): [string, string][] => [
  ['Refund to the customer', formatCurrency(result.refund_amount)],
  ['Provider share', formatCurrency(result.provider_amount)],
  ['Penalty owed by the provider', formatCurrency(result.penalty_amount)],
  ['Jèko fees', formatCurrency(result.fee_amount)],
  ['AWO commission', formatCurrency(result.commission_amount)],
];

/** One action per outcome the backend allows, with its amounts. */
const decisions = (stop: JobStop): FinanceAction[] =>
  stop.options.map((option) => ({
    label: outcomeLabel(option.outcome),
    variant: 'warning',
    description: (
      <div className="space-y-1">
        {resultRows(option).map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3">
            <span>{label}</span>
            <span className="font-semibold">{value}</span>
          </div>
        ))}
        <p className="pt-1 font-semibold">This cannot be undone.</p>
      </div>
    ),
    fields: [
      {
        name: 'note',
        label: 'What you checked (back office only)',
        type: 'textarea',
        maxLength: 1000,
      },
    ],
    validate: ({ note }) => requireText(note),
    run: ({ note }) => financeApi.decideJobStop(stop.id, option.outcome, note.trim()),
    success: 'Decision saved.',
  }));

export const JobStops: React.FC = () => (
  <FinanceListPage<JobStop>
    title="Stopped Jobs"
    description="Paid jobs stopped before the end, or with an absent customer. The money waits for a decision."
    resource="job-stops"
    itemName="stopped jobs"
    rowKey={(s) => s.id}
    statuses={['to_decide', 'waiting', 'settled']}
    defaultStatus="to_decide"
    columns={[
      bookingColumn<JobStop>(),
      personColumn<JobStop>('Customer', (s) => s.customer),
      personColumn<JobStop>('Provider', (s) => s.provider),
      textColumn<JobStop>('Case', (s) => humanize(s.kind)),
      amountColumn<JobStop>('Paid', (s) => s.paid_amount),
      statusColumn<JobStop>(),
      dateColumn<JobStop>('Decide by', (s) => s.decide_by),
    ]}
    drawerTitle="Stopped job"
    renderDetails={(s) => (
      <>
        <DetailsDrawer.Hero
          label="Paid by the customer"
          value={formatCurrency(s.paid_amount)}
          badge={<FinanceStatus status={s.status} size="md" />}
        />
        {s.is_late && (
          <DetailNote title="Late" text="The time to decide has passed." variant="danger" />
        )}
        <DetailRows
          title="Job"
          rows={[
            ['Booking', <BookingLink id={s.booking_id} />],
            ['Service', `${s.category} · ${formatDate(s.date)}`],
            ['Customer', `${s.customer.full_name} · ${s.customer.phone}`],
            ['Provider', `${s.provider.full_name} · ${s.provider.phone}`],
            ['Reported by', humanize(s.reported_by)],
            ['Time worked', `${s.minutes_done} of ${s.planned_minutes} min`],
            [
              'Provider distance from the address',
              s.distance_meters === null ? null : `${s.distance_meters.toLocaleString('en-US')} m`,
            ],
            [
              'Other side can answer until',
              s.status === 'waiting' ? formatDateTime(s.answer_until) : null,
            ],
          ]}
        />
        <DetailNote title="Reason given" text={s.reason} />
        <DetailNote title="Answer of the other side" text={s.answer_note} />
        {s.photo_urls.length > 0 && (
          <DetailsDrawer.Section title="Photos">
            <DetailsDrawer.Grid cols={3}>
              {s.photo_urls.map((url, index) => (
                <a key={url} href={url} target="_blank" rel="noreferrer">
                  <img
                    src={url}
                    alt={`Evidence ${index + 1}`}
                    loading="lazy"
                    className="w-full h-28 object-cover rounded-xl"
                  />
                </a>
              ))}
            </DetailsDrawer.Grid>
          </DetailsDrawer.Section>
        )}
        {s.result && (
          <DetailRows
            title={`Result: ${outcomeLabel(s.result.outcome)}`}
            rows={resultRows(s.result)}
          />
        )}
        <DetailNote
          title={s.decided_by ? `Decision by ${s.decided_by.full_name}` : 'Decision'}
          text={s.decision_note}
        />
      </>
    )}
    actions={(s) => (s.status === 'to_decide' ? decisions(s) : [])}
  />
);
