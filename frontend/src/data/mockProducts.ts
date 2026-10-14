/**
 * Temporary mock product data for UI prototyping only.
 * Replace with real data from the backend API during integration.
 */
import type { Product } from '../types/product';

const placeholderImage = '/product-placeholder.svg';

export const mockProducts: Product[] = [
  {
    id: 'scarf-classic-wool',
    name: 'شال صوف كلاسيك',
    description:
      'شال صوف ناعم ودافئ بتصميم كلاسيكي يناسب الإطلالات اليومية. مناسب لفصل الشتاء.',
    price: 350,
    images: [{ url: placeholderImage, alt: 'شال صوف كلاسيك' }],
    variants: [
      { id: 'red', name: 'أحمر' },
      { id: 'beige', name: 'بيج' },
      { id: 'black', name: 'أسود' },
    ],
    isActive: true,
  },
  {
    id: 'scarf-linen-summer',
    name: 'شال كتان صيفي',
    description:
      'شال كتان خفيف يمنح إطلالة أنيقة في الأجواء المعتدلة، متوفر بعدة ألوان.',
    price: 280,
    images: [{ url: placeholderImage, alt: 'شال كتان صيفي' }],
    variants: [
      { id: 'white', name: 'أبيض' },
      { id: 'olive', name: 'زيتي' },
    ],
    isActive: true,
  },
  {
    id: 'scarf-embroidered',
    name: 'شال مطرز يدويًا',
    description:
      'شال مطرز بتفاصيل يدوية فريدة، قطعة مميزة تضفي لمسة راقية على ملابسك.',
    price: 520,
    images: [{ url: placeholderImage, alt: 'شال مطرز يدويًا' }],
    isActive: true,
  },
  {
    id: 'scarf-silk',
    name: 'شال حرير فاخر',
    description:
      'شال حرير بملمس ناعم ولمعة أنيقة، مثالي للمناسبات والإطلالات الرسمية.',
    price: 640,
    images: [{ url: placeholderImage, alt: 'شال حرير فاخر' }],
    variants: [
      { id: 'gold', name: 'ذهبي' },
      { id: 'navy', name: 'كحلي' },
    ],
    isActive: true,
  },
];
