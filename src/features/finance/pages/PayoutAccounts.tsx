import React from 'react';
import { DetailsDrawer } from '../../../components/DetailsDrawer';
import { formatDateTime } from '../../../utils/formatters';
import { DetailNote, DetailRows } from '../components/FinanceDetails';
import { FinanceListPage } from '../components/FinanceListPage';
import { FinanceStatus } from '../components/FinanceStatus';
import { financeApi } from '../finance.api';
import type { PayoutAccount } from '../finance.types';
import { humanize } from '../utils/financeFormatters';
import { requireText } from '../utils/validation';
import { dateColumn, personColumn, statusColumn, textColumn } from '../utils/columns';

export const PayoutAccounts: React.FC = () => (
  <FinanceListPage<PayoutAccount>
    title="Payout Accounts"
    description="Mobile Money accounts of the providers. A provider is only paid on an approved account."
    resource="payout-accounts"
    itemName="payout accounts"
    rowKey={(a) => a.id}
    statuses={['pending', 'approved', 'rejected', 'replaced']}
    defaultStatus="pending"
    columns={[
      personColumn<PayoutAccount>('Provider', (a) => a.provider),
      textColumn<PayoutAccount>('Account holder', (a) => a.holder_name),
      textColumn<PayoutAccount>('Operator', (a) => humanize(a.operator)),
      textColumn<PayoutAccount>('Number', (a) => a.phone),
      statusColumn<PayoutAccount>(),
      dateColumn<PayoutAccount>('Sent', (a) => a.created_at),
    ]}
    drawerTitle="Payout account"
    renderDetails={(a) => (
      <>
        <DetailsDrawer.Hero
          label={humanize(a.operator)}
          value={a.phone}
          badge={<FinanceStatus status={a.status} size="md" />}
        />
        {a.status === 'pending' && (
          <DetailNote
            title="Compare the two names"
            text="The account must belong to the provider."
            variant="warning"
          />
        )}
        <DetailRows
          title="Owner"
          rows={[
            ['Provider', a.provider.full_name],
            ['Account holder', a.holder_name],
            ['Provider phone', a.provider.phone],
            ['Sent', formatDateTime(a.created_at)],
            ['Decided by', a.decided_by && a.decided_by.full_name],
            ['Decided', a.decided_at && formatDateTime(a.decided_at)],
          ]}
        />
        <DetailNote title="Rejection reason" text={a.rejection_reason} variant="danger" />
      </>
    )}
    actions={(a) =>
      a.status === 'pending'
        ? [
            {
              label: 'Reject',
              variant: 'danger',
              description: 'The provider receives this reason as you write it.',
              fields: [{ name: 'reason', label: 'Reason', type: 'textarea', maxLength: 500 }],
              validate: ({ reason }) => requireText(reason),
              run: ({ reason }) => financeApi.rejectPayoutAccount(a.id, reason.trim()),
              success: 'Account rejected.',
            },
            {
              label: 'Approve',
              variant: 'success',
              description: `All payouts of ${a.provider.full_name} will go to ${a.phone}, held by ${a.holder_name}. Failed payouts are sent again at once.`,
              run: () => financeApi.approvePayoutAccount(a.id),
              success: 'Account approved.',
            },
          ]
        : []
    }
  />
);
