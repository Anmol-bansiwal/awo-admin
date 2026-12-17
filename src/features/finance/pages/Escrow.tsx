import React from 'react';
import { AmountCards } from '../components/AmountCards';
import { usePaymentSummaryQuery } from '../hooks/useFinance';
import { PaymentListPage } from './Transactions';

/** Escrow vault oversight page (`/escrow`) with summary metrics, filtering, and detail drawer. */
export const Escrow: React.FC = () => {
  const { data } = usePaymentSummaryQuery();
  return (
    <PaymentListPage
      title="Escrow"
      description="Customer money held by Jèko until the job is done, then released or refunded."
      statuses={['held', 'released', 'refund_pending', 'refunded']}
      defaultStatus="held"
    >
      <AmountCards
        items={[
          { label: 'Held now', value: data?.held_now },
          { label: 'To refund now', value: data?.refund_pending_now },
          { label: 'Paid out (total)', value: data?.totals.paid_out },
          { label: 'Refunded (total)', value: data?.totals.refunded },
        ]}
      />
    </PaymentListPage>
  );
};
