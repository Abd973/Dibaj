const egpFormatter = new Intl.NumberFormat('ar-EG', {
  style: 'currency',
  currency: 'EGP',
  maximumFractionDigits: 0,
});

/** Format a numeric EGP amount for display. */
export function formatPrice(value: number): string {
  return egpFormatter.format(value);
}
