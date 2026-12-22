import React from 'react';
import { DetailsDrawer } from '../../../components/DetailsDrawer';
import { formatCurrency, formatDate, formatDateTime } from '../../../utils/formatters';
import { useTranslation } from '../../../i18n';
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

const OUTCOME_KEYS = new Set([
  'client_absent',
  'client_stopped',
  'provider_stopped',
  'full_refund',
  'paid_in_full',
]);

export const JobStops: React.FC = () => {
  const { t, lang } = useTranslation();

  const outcomeLabel = (outcome: string) =>
    OUTCOME_KEYS.has(outcome)
      ? t(`finance.jobStops.outcomes.${outcome as 'client_absent'}`)
      : humanize(outcome);

  const resultRows = (result: JobStopResult): [string, string][] => [
    [t('finance.jobStops.refundToCustomer'), formatCurrency(result.refund_amount)],
    [t('finance.jobStops.providerShare'), formatCurrency(result.provider_amount)],
    [t('finance.jobStops.penaltyOwed'), formatCurrency(result.penalty_amount)],
    [t('finance.jobStops.jekoFees'), formatCurrency(result.fee_amount)],
    [t('finance.jobStops.awoCommission'), formatCurrency(result.commission_amount)],
  ];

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
          <p className="pt-1 font-semibold">{t('finance.common.cannotUndo')}</p>
        </div>
      ),
      fields: [
        {
          name: 'note',
          label: t('finance.jobStops.whatChecked'),
          type: 'textarea',
          maxLength: 1000,
        },
      ],
      validate: ({ note }) => requireText(note, t('finance.common.minChars')),
      run: ({ note }) => financeApi.decideJobStop(stop.id, option.outcome, note.trim()),
      success: t('finance.jobStops.decisionSaved'),
    }));

  return (
    <FinanceListPage<JobStop>
      title={t('finance.jobStops.title')}
      description={t('finance.jobStops.description')}
      resource="job-stops"
      itemName={t('finance.jobStops.itemName')}
      rowKey={(s) => s.id}
      statuses={['to_decide', 'waiting', 'settled']}
      defaultStatus="to_decide"
      columns={[
        bookingColumn<JobStop>(t('finance.columns.booking')),
        personColumn<JobStop>(t('finance.columns.customer'), (s) => s.customer),
        personColumn<JobStop>(t('finance.columns.provider'), (s) => s.provider),
        textColumn<JobStop>(t('finance.columns.case'), (s) => humanize(s.kind)),
        amountColumn<JobStop>(t('finance.columns.paid'), (s) => s.paid_amount),
        statusColumn<JobStop>(t('finance.columns.status')),
        dateColumn<JobStop>(t('finance.columns.decideBy'), (s) => s.decide_by),
      ]}
      drawerTitle={t('finance.jobStops.drawerTitle')}
      renderDetails={(s) => (
        <>
          <DetailsDrawer.Hero
            label={t('finance.jobStops.paidByCustomer')}
            value={formatCurrency(s.paid_amount)}
            badge={<FinanceStatus status={s.status} size="md" />}
          />
          {s.is_late && (
            <DetailNote
              title={t('finance.jobStops.lateTitle')}
              text={t('finance.jobStops.lateText')}
              variant="danger"
            />
          )}
          <DetailRows
            title={t('finance.jobStops.jobTitle')}
            rows={[
              [t('finance.columns.booking'), <BookingLink id={s.booking_id} />],
              [t('finance.columns.service'), `${s.category} · ${formatDate(s.date)}`],
              [t('finance.columns.customer'), `${s.customer.full_name} · ${s.customer.phone}`],
              [t('finance.columns.provider'), `${s.provider.full_name} · ${s.provider.phone}`],
              [t('finance.jobStops.reportedBy'), humanize(s.reported_by)],
              [
                t('finance.jobStops.timeWorked'),
                t('finance.jobStops.minutesOf', {
                  done: s.minutes_done,
                  planned: s.planned_minutes,
                }),
              ],
              [
                t('finance.jobStops.distance'),
                s.distance_meters === null
                  ? null
                  : `${s.distance_meters.toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US')} m`,
              ],
              [
                t('finance.jobStops.answerUntil'),
                s.status === 'waiting' ? formatDateTime(s.answer_until) : null,
              ],
            ]}
          />
          <DetailNote title={t('finance.jobStops.reasonGiven')} text={s.reason} />
          <DetailNote title={t('finance.jobStops.answerNote')} text={s.answer_note} />
          {s.photo_urls.length > 0 && (
            <DetailsDrawer.Section title={t('finance.jobStops.photosTitle')}>
              <DetailsDrawer.Grid cols={3}>
                {s.photo_urls.map((url, index) => (
                  <a key={url} href={url} target="_blank" rel="noreferrer">
                    <img
                      src={url}
                      alt={t('finance.jobStops.evidenceAlt', { index: index + 1 })}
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
              title={t('finance.jobStops.resultTitle', { outcome: outcomeLabel(s.result.outcome) })}
              rows={resultRows(s.result)}
            />
          )}
          <DetailNote
            title={
              s.decided_by
                ? t('finance.jobStops.decisionBy', { name: s.decided_by.full_name })
                : t('finance.jobStops.decision')
            }
            text={s.decision_note}
          />
        </>
      )}
      actions={(s) => (s.status === 'to_decide' ? decisions(s) : [])}
    />
  );
};
