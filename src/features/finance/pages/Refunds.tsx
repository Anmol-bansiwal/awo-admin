import React from 'react';
import { DetailsDrawer } from '../../../components/DetailsDrawer';
import { formatCurrency, formatDateTime } from '../../../utils/formatters';
import { useTranslation } from '../../../i18n';
import type { FinanceAction } from '../components/FinanceActionModal';
import { BookingLink, DetailNote, DetailRows } from '../components/FinanceDetails';
import { FinanceListPage } from '../components/FinanceListPage';
import { FinanceStatus } from '../components/FinanceStatus';
import { financeApi } from '../finance.api';
import type { Refund } from '../finance.types';
import { humanize } from '../utils/financeFormatters';
import {
  amountColumn,
  bookingColumn,
  dateColumn,
  personColumn,
  statusColumn,
  textColumn,
} from '../utils/columns';

const OPERATORS = ['wave', 'orange', 'mtn', 'moov', 'djamo'];
const IVORIAN_PHONE = /^\+225\d{10}$/;

export const Refunds: React.FC = () => {
  const { t } = useTranslation();

  const refundActions = (refund: Refund): FinanceAction[] => {
    const amount = formatCurrency(refund.amount);
    if (refund.status === 'awaiting_approval') {
      return [
        {
          label: t('finance.refunds.approveRefund'),
          variant: 'success',
          description: t('finance.refunds.approveDesc', {
            amount,
            name: refund.customer.full_name,
          }),
          run: () => financeApi.approveRefund(refund.id),
          success: t('finance.refunds.approveSuccess'),
        },
      ];
    }
    if (refund.status !== 'failed') return [];
    if (refund.method === 'jeko') {
      return [
        {
          label: t('finance.refunds.checkAgain'),
          variant: 'success',
          description: t('finance.refunds.checkAgainDesc'),
          run: () => financeApi.retryRefund(refund.id),
          success: t('finance.refunds.checkAgainSuccess'),
        },
      ];
    }
    return [
      {
        label: t('finance.refunds.sendAgain'),
        variant: 'success',
        description: t('finance.refunds.sendAgainDesc', {
          amount,
          name: refund.customer.full_name,
        }),
        fields: [
          { name: 'operator', label: t('finance.refunds.otherOperator'), type: 'select', options: OPERATORS },
          { name: 'phone', label: t('finance.refunds.otherNumber'), type: 'text', placeholder: '+2250700000000' },
        ],
        validate: ({ operator = '', phone = '' }) => {
          if (!operator && !phone.trim()) return null;
          if (!operator) return t('finance.refunds.chooseOperatorError');
          return IVORIAN_PHONE.test(phone.trim())
            ? null
            : t('finance.refunds.phoneFormatError');
        },
        run: ({ operator, phone }) =>
          financeApi.retryRefund(refund.id, operator ? { operator, phone: phone.trim() } : undefined),
        success: t('finance.refunds.sendAgainSuccess'),
      },
    ];
  };

  return (
    <FinanceListPage<Refund>
      title={t('finance.refunds.title')}
      description={t('finance.refunds.description')}
      resource="refunds"
      itemName={t('finance.refunds.itemName')}
      rowKey={(r) => r.id}
      statuses={['awaiting_approval', 'scheduled', 'processing', 'completed', 'failed', 'rejected']}
      columns={[
        bookingColumn<Refund>(t('finance.columns.booking')),
        personColumn<Refund>(t('finance.columns.customer'), (r) => r.customer),
        amountColumn<Refund>(t('finance.columns.amount'), (r) => r.amount),
        textColumn<Refund>(t('finance.columns.reason'), (r) => humanize(r.reason)),
        statusColumn<Refund>(t('finance.columns.status')),
        dateColumn<Refund>(t('finance.columns.created'), (r) => r.created_at),
      ]}
      drawerTitle={t('finance.refunds.drawerTitle')}
      renderDetails={(r) => (
        <>
          <DetailsDrawer.Hero
            label={t('finance.refunds.toCustomer')}
            value={formatCurrency(r.amount)}
            badge={<FinanceStatus status={r.status} size="md" />}
          />
          <DetailNote title={t('finance.refunds.problemTitle')} text={r.problem && humanize(r.problem)} variant="danger" />
          {r.missing_amount > 0 && (
            <DetailNote
              title={t('finance.refunds.amountMissingTitle')}
              text={t('finance.refunds.amountMissingText', {
                amount: formatCurrency(r.missing_amount),
              })}
              variant="warning"
            />
          )}
          <DetailRows
            title={t('finance.refunds.amountTitle')}
            rows={[
              [t('finance.refunds.paidByCustomer'), formatCurrency(r.paid_amount)],
              [t('finance.refunds.penalty'), r.penalty_amount ? formatCurrency(r.penalty_amount) : null],
              [
                r.fee_paid_by === 'awo'
                  ? t('finance.refunds.feesPaidByAwo')
                  : t('finance.refunds.feesPaidBy', { party: r.fee_paid_by }),
                formatCurrency(r.fee_amount),
              ],
              [
                t('finance.refunds.reallyReturned'),
                r.returned_amount === null ? null : formatCurrency(r.returned_amount),
              ],
            ]}
          />
          <DetailRows
            title={t('finance.refunds.refundTitle')}
            rows={[
              [t('finance.columns.booking'), <BookingLink id={r.booking_id} />],
              [t('finance.columns.customer'), `${r.customer.full_name} · ${r.customer.phone}`],
              [t('finance.columns.reason'), humanize(r.reason)],
              [
                t('finance.refunds.sentBy'),
                r.method === 'jeko'
                  ? t('finance.refunds.jekoRefund')
                  : t('finance.refunds.mobileMoneyTransfer'),
              ],
              [t('finance.refunds.account'), r.account && `${humanize(r.account.operator)} · ${r.account.phone}`],
              [t('finance.columns.created'), formatDateTime(r.created_at)],
              [t('finance.refunds.completed'), r.completed_at && formatDateTime(r.completed_at)],
              [t('finance.refunds.decidedBy'), r.decided_by && r.decided_by.full_name],
            ]}
          />
        </>
      )}
      actions={refundActions}
    />
  );
};
