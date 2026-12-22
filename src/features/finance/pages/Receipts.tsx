import React from 'react';
import { DetailsDrawer } from '../../../components/DetailsDrawer';
import { formatCurrency, formatDate, formatDateTime } from '../../../utils/formatters';
import { useTranslation } from '../../../i18n';
import { BookingLink, DetailRows } from '../components/FinanceDetails';
import { FinanceListPage } from '../components/FinanceListPage';
import type { Receipt } from '../finance.types';
import { humanize } from '../utils/financeFormatters';
import { amountColumn, bookingColumn, dateColumn, textColumn } from '../utils/columns';

export const Receipts: React.FC = () => {
  const { t } = useTranslation();
  return (
    <FinanceListPage<Receipt>
      title={t('finance.receipts.title')}
      description={t('finance.receipts.description')}
      resource="receipts"
      itemName={t('finance.receipts.itemName')}
      rowKey={(r) => r.number}
      columns={[
        textColumn<Receipt>(t('finance.receipts.number'), (r) => r.number),
        bookingColumn<Receipt>(t('finance.columns.booking')),
        textColumn<Receipt>(t('finance.columns.customer'), (r) => r.customer_name),
        textColumn<Receipt>(t('finance.columns.service'), (r) => r.service),
        amountColumn<Receipt>(t('finance.columns.amount'), (r) => r.amount),
        amountColumn<Receipt>(t('finance.columns.refunded'), (r) => r.refunded_amount),
        dateColumn<Receipt>(t('finance.columns.issued'), (r) => r.issued_at),
      ]}
      drawerTitle={t('finance.receipts.drawerTitle')}
      renderDetails={(r) => (
        <>
          <DetailsDrawer.Hero label={r.number} value={formatCurrency(r.amount)} />
          <DetailRows
            title={t('finance.receipts.drawerTitle')}
            rows={[
              [t('finance.columns.booking'), <BookingLink id={r.booking_id} />],
              [t('finance.columns.customer'), r.customer_name],
              [t('finance.columns.service'), `${r.service} · ${formatDate(r.job_date)}`],
              [t('finance.receipts.refundedSince'), formatCurrency(r.refunded_amount)],
              [t('finance.receipts.paymentMethod'), humanize(r.payment_method)],
              [t('finance.receipts.jekoReference'), r.payment_reference],
              [t('finance.columns.issued'), formatDateTime(r.issued_at)],
            ]}
          />
        </>
      )}
    />
  );
};
