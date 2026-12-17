/** Same code as the backend gives a booking, e.g. `#AW4F99C7`. */
export const bookingCode = (bookingId: string): string =>
  `#AW${bookingId.replace(/-/g, '').slice(-6).toUpperCase()}`;

/** `refund_pending` → `Refund pending`. */
export const humanize = (code?: string | null): string => {
  if (!code) return '—';
  const text = code.replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
};
