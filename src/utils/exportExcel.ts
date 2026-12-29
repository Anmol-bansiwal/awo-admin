import type { AdminLanguage } from '../store/useLanguageStore';
import { translate } from '../i18n';
import { formatCurrency, formatDate } from './formatters';
import type { Customer } from '../features/customers/customers.types';
import { getEffectiveProviderLevel, type Provider } from '../features/providers/providers.types';
import type { Booking } from '../features/bookings/bookings.types';

export type DatePeriod = 'all' | '7d' | '10d' | '30d' | '90d' | '365d';

export const DATE_PERIOD_OPTIONS: DatePeriod[] = ['all', '7d', '10d', '30d', '90d', '365d'];

const PERIOD_DAYS: Record<Exclude<DatePeriod, 'all'>, number> = {
  '7d': 7,
  '10d': 10,
  '30d': 30,
  '90d': 90,
  '365d': 365,
};

const MAX_FETCH_PAGES = 10;

/** Returns the start-of-day cutoff Date for a rolling period filter, or null for `all`. */
export function getPeriodCutoff(period: DatePeriod): Date | null {
  if (period === 'all') return null;
  const days = PERIOD_DAYS[period];
  const cutoff = new Date();
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - (days - 1));
  return cutoff;
}

/** Filters records whose `created_at` falls on or after `cutoff`. */
export function filterByPeriod<T extends { created_at?: string | null }>(
  items: T[],
  cutoff: Date | null
): T[] {
  if (!cutoff) return items;
  return items.filter((item) => {
    if (!item.created_at) return false;
    const d = new Date(item.created_at);
    return !Number.isNaN(d.getTime()) && d >= cutoff;
  });
}

/** Paginates a list endpoint (`page_size = 100`, capped at 1,000 items) for period filtering & export. */
export async function fetchAllPages<T>(
  fetchPage: (page: number, pageSize: number) => Promise<{ data?: T[]; metadata?: { total?: number } }>
): Promise<{ items: T[]; total: number }> {
  const first = await fetchPage(1, 100);
  const firstItems = Array.isArray(first?.data) ? first.data : [];
  const total = first?.metadata?.total ?? firstItems.length;
  if (total <= firstItems.length || firstItems.length === 0) {
    return { items: firstItems, total };
  }

  const totalPages = Math.min(MAX_FETCH_PAGES, Math.ceil(total / 100));
  const rest = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, i) => fetchPage(i + 2, 100))
  );
  const items = [...firstItems];
  for (const res of rest) {
    if (Array.isArray(res?.data)) items.push(...res.data);
  }
  return { items, total };
}

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsvRow(cells: unknown[]): string {
  return cells.map(escapeCsvCell).join(',');
}

function downloadCsv(filename: string, rows: string[]): void {
  // UTF-8 BOM ensures Excel opens French accents properly without an import wizard
  const csvContent = `\uFEFF${rows.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportCustomersToExcel(
  lang: AdminLanguage,
  period: DatePeriod,
  customers: Customer[]
): void {
  const t = (key: Parameters<typeof translate>[1]) => translate(lang, key);
  const periodLabel = t(`dashboard.periodFilter.${period}`);
  const rows: string[] = [
    toCsvRow([t('dashboard.kpis.customers'), periodLabel, customers.length]),
    '',
    toCsvRow([
      t('dashboard.export.cols.name'),
      t('dashboard.export.cols.phone'),
      t('dashboard.export.cols.email'),
      t('dashboard.export.cols.status'),
      t('dashboard.export.cols.createdAt'),
    ]),
    ...customers.map((c) =>
      toCsvRow([
        c.full_name || '—',
        c.phone || '—',
        c.email || '—',
        c.status || '—',
        formatDate(c.created_at),
      ])
    ),
  ];

  downloadCsv(`awo-customers-${period}-${new Date().toISOString().slice(0, 10)}.csv`, rows);
}

export function exportProvidersToExcel(
  lang: AdminLanguage,
  period: DatePeriod,
  providers: Provider[]
): void {
  const t = (key: Parameters<typeof translate>[1]) => translate(lang, key);
  const periodLabel = t(`dashboard.periodFilter.${period}`);
  const rows: string[] = [
    toCsvRow([t('dashboard.kpis.providers'), periodLabel, providers.length]),
    '',
    toCsvRow([
      t('dashboard.export.cols.name'),
      t('dashboard.export.cols.phone'),
      t('dashboard.export.cols.email'),
      t('dashboard.export.cols.level'),
      t('dashboard.export.cols.status'),
      t('dashboard.export.cols.kyc'),
      t('dashboard.export.cols.createdAt'),
    ]),
    ...providers.map((p) =>
      toCsvRow([
        p.full_name || '—',
        p.phone || '—',
        p.email || '—',
        getEffectiveProviderLevel(p) || '—',
        p.status || '—',
        p.kyc_status ?? p.provider?.kyc_status ?? '—',
        formatDate(p.created_at),
      ])
    ),
  ];

  downloadCsv(`awo-providers-${period}-${new Date().toISOString().slice(0, 10)}.csv`, rows);
}

export function exportBookingsToExcel(
  lang: AdminLanguage,
  period: DatePeriod,
  bookings: Booking[]
): void {
  const t = (key: Parameters<typeof translate>[1]) => translate(lang, key);
  const periodLabel = t(`dashboard.periodFilter.${period}`);
  const rows: string[] = [
    toCsvRow([t('dashboard.export.bookingsSection'), periodLabel, bookings.length]),
    '',
    toCsvRow([
      t('dashboard.export.cols.bookingCode'),
      t('dashboard.export.cols.customer'),
      t('dashboard.export.cols.provider'),
      t('dashboard.export.cols.service'),
      t('dashboard.export.cols.price'),
      t('dashboard.export.cols.status'),
      t('dashboard.export.cols.createdAt'),
    ]),
    ...bookings.map((b) => {
      const serviceName =
        typeof b.service === 'string'
          ? b.service
          : b.service?.name || b.service?.title || b.service_name || b.category_name || '—';
      const amount = b.total_amount ?? b.amount ?? b.escrow?.amount;
      return toCsvRow([
        b.booking_code || b.reference_number || `#${b.id.slice(0, 8)}`,
        b.customer?.full_name || b.customer?.name || '—',
        b.provider?.full_name || b.provider?.name || t('dashboard.recentBookings.unassigned'),
        serviceName,
        amount !== undefined && amount !== null ? formatCurrency(amount) : '—',
        b.status || '—',
        formatDate(b.created_at),
      ]);
    }),
  ];

  downloadCsv(`awo-bookings-${period}-${new Date().toISOString().slice(0, 10)}.csv`, rows);
}
