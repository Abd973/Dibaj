import type { ProductCategory } from './types/product';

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
  /** Same line as WhatsApp, formatted for display. */
  phoneDisplay: '010 1266 2400',
  messengerUrl: 'https://m.me/61565206629320',
  facebookUrl: 'https://www.facebook.com/share/1CVNpzGWZD/',
} as const;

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

/** The direct phone line is the same number as WhatsApp. */
export function phoneLink() {
  return store.whatsappPhone ? `tel:+${store.whatsappPhone}` : 'tel:';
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
  /** The two storefront sections: home-page entries and their own pages. */
  categories: {
    women: {
      label: 'حريمي',
      title: 'شالات حريمي',
      description:
        'تشكيلة من الشالات الناعمة بألوان هادئة وتشطيبات أنيقة، تناسب يومك وخروجاتك.',
      image: '/colored.jpg',
      imageAlt: 'شال ديباج بني بتشطيب أنيق',
    },
    men: {
      label: 'رجالي',
      title: 'شالات رجالي',
      description: 'شالات رجالية بخامات متينة وألوان رصينة، تجمع بين الدفء والأناقة.',
      image: '/scarfes-image.png',
      imageAlt: 'مجموعة شالات ديباج بألوان متناسقة',
    },
  } satisfies Record<ProductCategory, {
    label: string;
    title: string;
    description: string;
    image: string;
    imageAlt: string;
  }>,

  /** «نبذة عن ديباج» — the seller's story, shown on the home page. */
  about: {
    title: 'نبذة عن ديباج',
    paragraphs: [
      'في ديباج، نحرص على تقديم شالات تجمع بين الجودة والأناقة والمتانة.',
      'نتميز باختيار المنتجات الباكستانية المعروفة بجودة خاماتها، وتناسق ألوانها، وأناقة تصميماتها. كما تتميز منتجاتنا بتركيبة من الصوف الممزوج بالقطن، لنقدم لعملائنا منتجات تجمع بين الملمس المريح والجودة التي تدوم.',
      'على مدار أكثر من 10 سنوات في السوق المصري، بنينا ثقة عملائنا من خلال الاهتمام بجودة منتجاتنا والحرص على تقديم الأفضل دائمًا.',
      'واليوم، نفخر بثقة أكثر من 7,000 عميل من مختلف محافظات مصر.',
    ],
    stats: [
      { value: '+10', label: 'سنوات في السوق المصري' },
      { value: '+7,000', label: 'عميل يثق في ديباج' },
      { value: 'صوف + قطن', label: 'ملمس مريح وجودة تدوم' },
    ],
  },

  /** The dedicated page reached from the home menu. */
  reviewsPage: {
    title: 'آراء العملاء',
    intro: 'صور حقيقية من رسائل عملائنا، بدون تعديل.',
  },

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
   * «سياسة الاستلام والشحن» shown after the products and on the home page.
   *
   * Marketing copy lives in code for now, so changing it needs a deploy. Every
   * promise here must stay true: the customer reads it as a guarantee.
   */
  receivingPolicy: {
    title: 'سياسة الاستلام والشحن',
    intro:
      'في ديباج، راحتك وثقتك في منتجاتنا من أولوياتنا، ولذلك نوفر لك تجربة شراء سهلة ومطمئنة.',
    steps: [
      {
        title: 'المعاينة قبل الاستلام',
        text: 'يمكنك معاينة المنتج قبل الاستلام للتأكد من الجودة والخامة والمقاس.',
        note: 'في حالة وجود اختلاف بين المنتج المستلم والصور المعروضة، لا تتحمل أي مصاريف شحن.',
      },
      {
        title: 'الشحن والتوصيل',
        text: 'يتم شحن جميع الطلبات من خلال شركة J&T Express.',
        note: 'مدة التوصيل المتوقعة من يوم إلى 4 أيام كحد أقصى، حسب المحافظة ومنطقة التسليم.',
      },
    ],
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

