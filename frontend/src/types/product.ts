export interface ProductImage {
  url: string;
  alt: string;
}

export interface ProductVariant {
  id: number;
  name: string;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  /** Unit price in EGP. */
  price: number;
  images: ProductImage[];
  variants: ProductVariant[];
  isActive: boolean;
}
