// `-u-nu-latn` keeps the Arabic currency label (ج.م.) and RTL placement but
// renders the digits as 750 instead of ٧٥٠, which is what the seller asked for.
const egpFormatter = new Intl.NumberFormat('ar-EG-u-nu-latn', {
  style: 'currency',
  currency: 'EGP',
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat('ar-EG', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Africa/Cairo',
});

/** Format a numeric EGP amount for display. */
export function formatPrice(value: number): string {
  return egpFormatter.format(value);
}

/** Format an ISO timestamp from the API in Cairo time. */
export function formatDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date);
}
