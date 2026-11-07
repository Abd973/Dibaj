export const store = {
  nameAr: 'ديباج',
  nameEn: 'Dibaj',
  tagline: 'شالات أنيقة باكستانية',
  /**
   * Temporary contact placeholders.
   * TODO: fill these with the real seller contact details before launch.
   * `whatsappPhone` should be country code + number with no "+", e.g. 201234567890.
   */
  whatsappPhone: '201012662400',
  messengerUrl: 'https://m.me/61565206629320',
} as const;

export function whatsappLink(message = 'مرحبًا') {
  const base = store.whatsappPhone
    ? `https://wa.me/${store.whatsappPhone}`
    : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(message)}`;
}

/**
 * Marketing copy for the storefront.
 *
 * This lives in code (not the database) for now, so editing it needs a deploy.
 * If the seller later wants to edit it from the dashboard, this moves into a
 * table plus admin fields.
 *
 * TODO(seller): every claim below is a promise to the customer and must be
 * confirmed as true before launch — the fabric blend, the size/weight, cash on
 * delivery, and inspection before payment.
 */
export const marketing = {
  product: {
    /** The button that opens a product's order form in the catalogue. */
    primaryCta: 'اطلب الآن',
    inspection: {
      title: 'معاينة قبل الاستلام',
      text: 'افتح الطلب وعاين الخامة والمقاس واللون بنفسك قبل ما تدفع، وتأكد إن كل حاجة زي ما تتوقع.',
    },
    /**
     * Collection-wide detail cards. Product-specific facts (available colours)
     * are read from the product itself, not from here.
     */
    details: [
      {
        title: 'الخامة',
        text: 'قطن وصوف بملمس ناعم وتشطيب نظيف من الحواف، خفيف على الرقبة ودافئ في الجو البارد.',
      },
      {
        title: 'المقاس والوزن',
        text: 'مقاس كبير حوالي 2.5 × 1.5 متر ووزن يقارب 900 جرام، يكفي للف والحمل بسهولة.',
      },
      {
        title: 'اللون',
        text: 'درجات هادئة تنسّق مع الملابس اليومية، ويمكنك اختيار اللون من نموذج الطلب.',
      },
    ],
    faq: [
      {
        question: 'كم تستغرق مدة التوصيل؟',
        answer: 'من يومين إلى أربعة أيام عمل داخل مصر، حسب المحافظة.',
      },
      {
        question: 'كيف تُحسب رسوم الشحن؟',
        answer:
          'تُحسب حسب المحافظة التي تختارها في نموذج الطلب، وتظهر لك قبل تأكيد الطلب — وقد يصبح الشحن مجاني عند وصول الكمية للحد المعلن.',
      },
      {
        question: 'هل أستطيع معاينة الشال قبل الدفع؟',
        answer: 'نعم، يمكنك فتح الطلب ومعاينة الخامة والمقاس واللون قبل أن تدفع.',
      },
      {
        question: 'هل يوجد أكثر من لون؟',
        answer:
          'الألوان المتاحة تظهر في نموذج الطلب، وتُحدَّث أولًا بأول من المتجر.',
      },
      {
        question: 'كيف أتابع طلبي بعد إرساله؟',
        answer:
          'سنتواصل معك على رقم الهاتف الذي أدخلته لتأكيد الطلب وتحديد موعد التوصيل.',
      },
    ],
    /**
     * Real customer quotes only — an invented testimonial is a false claim.
     * The section is hidden while this array is empty, so paste verified quotes
     * (name + text) here to turn it on.
     */
    reviews: [] as { name: string; text: string }[],
  },
} as const;
