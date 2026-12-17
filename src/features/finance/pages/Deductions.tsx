import React from 'react';
import { DetailsDrawer } from '../../../components/DetailsDrawer';
import { formatCurrency, formatDateTime } from '../../../utils/formatters';
import type { FinanceAction } from '../components/FinanceActionModal';
import { BookingLink, DetailNote, DetailRows } from '../components/FinanceDetails';
import { FinanceListPage } from '../components/FinanceListPage';
import { FinanceStatus } from '../components/FinanceStatus';
import { financeApi } from '../finance.api';
import type { Deduction } from '../finance.types';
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

function deductionActions(deduction: Deduction): FinanceAction[] {
  const { provider } = deduction;
  const actions: FinanceAction[] = [];
  if (provider.jobs_paused) {
    actions.push({
      label: 'Allow new jobs',
      variant: 'warning',
      description: `${provider.full_name} gets no new jobs because of no-shows. This lets them receive jobs again.`,
      run: () => financeApi.resumeJobs(provider.id),
      success: `${provider.full_name} can receive jobs again.`,
    });
  }
  if (deduction.status === 'open') {
    actions.push({
      label: 'Waive',
      variant: 'danger',
      description: `Drops the ${formatCurrency(deduction.amount - deduction.withheld_amount)} still owed. What was already withheld is not given back.`,
      fields: [{ name: 'reason', label: 'Reason', type: 'textarea', maxLength: 300 }],
      validate: ({ reason }) => requireText(reason),
      run: ({ reason }) => financeApi.waiveDeduction(deduction.id, reason.trim()),
      success: 'Deduction waived.',
    });
  }
  return actions;
}

export const Deductions: React.FC = () => (
  <FinanceListPage<Deduction>
    title="Provider Deductions"
    description="Penalties and fees owed by providers, withheld from their next payouts."
    resource="deductions"
    itemName="deductions"
    rowKey={(d) => d.id}
    statuses={['open', 'settled', 'waived']}
    columns={[
      bookingColumn<Deduction>(),
      personColumn<Deduction>('Provider', (d) => d.provider),
      textColumn<Deduction>('Reason', (d) => humanize(d.reason)),
      amountColumn<Deduction>('Amount', (d) => d.amount),
      amountColumn<Deduction>('Withheld', (d) => d.withheld_amount),
      statusColumn<Deduction>(),
      dateColumn<Deduction>('Created', (d) => d.created_at),
    ]}
    drawerTitle="Deduction details"
    renderDetails={(d) => (
      <>
        <DetailsDrawer.Hero
          label={humanize(d.reason)}
          value={formatCurrency(d.amount)}
          badge={<FinanceStatus status={d.status} size="md" />}
        />
        <DetailRows
          title="Deduction"
          rows={[
            ['Booking', <BookingLink id={d.booking_id} />],
            ['Provider', `${d.provider.full_name} · ${d.provider.phone}`],
            ['New jobs', d.provider.jobs_paused ? 'Paused (no-shows)' : 'Allowed'],
            ['Already withheld', formatCurrency(d.withheld_amount)],
            ['Created', formatDateTime(d.created_at)],
          ]}
        />
        <DetailNote title="Why it was waived" text={d.note} />
      </>
    )}
    actions={deductionActions}
  />
);
