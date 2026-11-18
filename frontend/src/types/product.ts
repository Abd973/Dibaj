export interface ProductImage {
  url: string;
  alt: string;
}

export interface ProductVariant {
  id: number;
  name: string;
}

/** The storefront section a product is sold in. */
export type ProductCategory = 'men' | 'women';

export interface Product {
  id: number;
  name: string;
  description: string;
  /** Unit price in EGP — the amount actually charged. */
  price: number;
  /** Optional "before" price, shown crossed out after «بدل»; never charged. */
  compareAtPrice: number | null;
  category: ProductCategory;
  images: ProductImage[];
  variants: ProductVariant[];
  isActive: boolean;
}
