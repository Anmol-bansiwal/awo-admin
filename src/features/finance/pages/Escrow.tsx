import React from 'react';
import { AmountCards } from '../components/AmountCards';
import { usePaymentSummaryQuery } from '../hooks/useFinance';
import { useTranslation } from '../../../i18n';
import { PaymentListPage } from './Transactions';

/** Escrow vault oversight page (`/escrow`) with summary metrics, filtering, and detail drawer. */
export const Escrow: React.FC = () => {
  const { t } = useTranslation();
  const { data } = usePaymentSummaryQuery();
  return (
    <PaymentListPage
      title={t('finance.escrow.title')}
      description={t('finance.escrow.description')}
      statuses={['held', 'released', 'refund_pending', 'refunded']}
      defaultStatus="held"
    >
      <AmountCards
        items={[
          { label: t('finance.escrow.heldNow'), value: data?.held_now },
          { label: t('finance.escrow.toRefundNow'), value: data?.refund_pending_now },
          { label: t('finance.escrow.paidOutTotal'), value: data?.totals.paid_out },
          { label: t('finance.escrow.refundedTotal'), value: data?.totals.refunded },
        ]}
      />
    </PaymentListPage>
  );
};
