/**
 * Centralized formatting utilities for dates, currency, numbers, and strings.
 */

import { getStoredAdminLanguage } from '../store/useLanguageStore';

function getIntlLocale(): string {
  return getStoredAdminLanguage() === 'fr' ? 'fr-FR' : 'en-US';
}

/**
 * Formats an ISO string or Date into standard readable date format (e.g., "Sep 15, 2026").
 */
export function formatDate(
  dateInput?: string | number | Date | null,
  options?: Intl.DateTimeFormatOptions
): string {
  if (!dateInput) return '—';
  try {
    const date = typeof dateInput === 'string' || typeof dateInput === 'number' ? new Date(dateInput) : dateInput;
    if (isNaN(date.getTime())) return '—';
    return date.toLocaleDateString(
      getIntlLocale(),
      options || {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }
    );
  } catch {
    return '—';
  }
}

/**
 * Formats an ISO string or Date into date with time (e.g., "Sep 15, 2026, 08:30 AM").
 */
export function formatDateTime(
  dateInput?: string | number | Date | null
): string {
  if (!dateInput) return '—';
  try {
    const date = typeof dateInput === 'string' || typeof dateInput === 'number' ? new Date(dateInput) : dateInput;
    if (isNaN(date.getTime())) return '—';
    return date.toLocaleDateString(getIntlLocale(), {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

/**
 * Formats a numeric currency value (e.g., F CFA 1,250).
 */
export function formatCurrency(
  amount?: number | string | null,
  currency = 'XOF'
): string {
  if (amount === undefined || amount === null || amount === '') return '—';
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(num)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(num);
}
