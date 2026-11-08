export const store = {
  nameAr: 'ديباج',
  nameEn: 'Dibaj',
  tagline: 'شالات أنيقة باكستانية',
  /** English descriptor shown under the wordmark, styled in all caps. */
  taglineEn: 'Pakistani Luxury',
  /**
   * Temporary contact placeholders.
   * TODO: fill these with the real seller contact details before launch.
   * `whatsappPhone` should be country code + number with no "+", e.g. 201234567890.
   */
  whatsappPhone: '201012662400',
  messengerUrl: 'https://m.me/61565206629320',  } as const;

/** One piece of real customer feedback shown in the «آراء العملاء» section. */
export interface CustomerReview {
  /** Photo or screenshot, served from `frontend/public`, e.g. '/reviews/one.jpg'. */
  image?: string;
  /** Describes the image for screen readers; leave out for decorative photos. */
  imageAlt?: string;
}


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
    /**
     * Customer feedback for the «آراء العملاء» section at the end of the page.
     *
     * Only real feedback from real customers: an invented quote is a false claim.
     * Drop the photos into `public/reviews/` and reference them as `/reviews/<file>`,
     * e.g. '/reviews/amal.jpg'. The whole section stays hidden while this list is
     * empty, so the page looks exactly as it does today until the first real review
     * is added.
     *
     * To turn it on, uncomment the example below and replace it with your own:
     * { name: 'أم محمد', text: 'باقة شالات راقة والتوصيل سريع.',
     *   image: '/reviews/amal.jpg', imageAlt: 'صورة من رسالة العميلة' },
     */
    /**
     * Customer feedback for the «آراء العملاء» section at the end of the page.
     *
     * Only real feedback from real customers: an invented quote is a false claim.
     * Drop the photos into `public/reviews/` and reference them as `/reviews/<file>`,
     * e.g. '/reviews/amal.jpg'. The whole section stays hidden while this list is
     * empty, so the page looks exactly as it does today until the first real review
     * is added.
     *
     * To turn it on, uncomment the example below and replace it with your own:
     * { name: 'أم محمد', text: 'باقة شالات راقة والتوصيل سريع.',
     *   image: '/reviews/amal.jpg', imageAlt: 'صورة من رسالة العميلة' },
     */
    reviews: [] as { name: string; text: string }[],
  },

  /**
   * «سياسة الاستلام والمعاينة» shown right after the catalogue.
   *
   * Marketing copy lives in code for now, so changing it needs a deploy. Every
   * promise here must stay true: the customer reads it as a guarantee.
   */
  receivingPolicy: {
    title: 'سياسة الاستلام والمعاينة',
    inspection: 'متاح معاينة قبل الاستلام للتأكد من جودة المنتج والقياس…',
    noShippingFeeOnMismatch: 'بدون دفع أي مصاريف شحن في حالة مخالفة الواقع للصور.',
  },

  /**
   * Colour-range picture shown between the catalogue and the receiving policy.
   * Files in `frontend/public` are referenced from the site root, so the path
   * starts with `/`. Its own Arabic labels are part of the artwork, which is why
   * the alt text repeats the colour names for screen readers.
   */
  variants: {
    title: 'الألوان المتاحة',
    image: '/variants.jpg',
    alt: 'تشكيلة ألوان شالات ديباج: جمالي، أوف وايت، أسود، كحلي، ورمادي',
  },
} as const;

/** One piece of real customer feedback shown in the «آراء العملاء» section. */
export interface CustomerReview {
  /** Photo or screenshot, served from `frontend/public`, e.g. '/reviews/one.jpg'. */
  image?: string;
  /** Describes the image for screen readers; leave out for decorative photos. */
  imageAlt?: string;
}


export const customerReviews: readonly CustomerReview[] = [
  // The section only appears when this list has at least one entry. Replace the
  // example below with your real feedback, then drop the photo in `public/reviews/`:
  {
    image: '/reviews/5.jpg',
    imageAlt: 'صورة من رسالة العميلة',
  },
  {
    image: '/reviews/8.jpg',
    imageAlt: 'صورة من رسالة العميلة',
  },
  {
    image: '/reviews/3.jpg',
    imageAlt: 'صورة من رسالة العميلة',
  },
  {
    image: '/reviews/4.jpg',
    imageAlt: 'صورة من رسالة العميلة',
  },
  {
    image: '/reviews/1.jpg',
    imageAlt: 'صورة من رسالة العميلة',
  },
  {
    image: '/reviews/6.jpg',
    imageAlt: 'صورة من رسالة العميلة',
  },
  {
    image: '/reviews/7.jpg',
    imageAlt: 'صورة من رسالة العميلة',
  },
  {
    image: '/reviews/2.jpg',
    imageAlt: 'صورة من رسالة العميلة',
  }
];

