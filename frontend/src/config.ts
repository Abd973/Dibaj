export const store = {
  nameAr: 'ديباج',
  nameEn: 'Dibaj',
  tagline: 'شالات أنيقة بلمسة مصرية',
  /**
   * Temporary contact placeholders.
   * TODO: fill these with the real seller contact details before launch.
   * `whatsappPhone` should be country code + number with no "+", e.g. 201234567890.
   */
  whatsappPhone: '',
  messengerUrl: '',
} as const;

export function whatsappLink(message = 'مرحبًا، أريد الاستفسار عن المنتجات') {
  const base = store.whatsappPhone
    ? `https://wa.me/${store.whatsappPhone}`
    : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(message)}`;
}
