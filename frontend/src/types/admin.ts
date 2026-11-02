export interface AdminProductVariant {
  id: number;
  name: string;
  isActive: boolean;
  sortOrder: number;
}

export interface AdminProductImage {
  id: number;
  url: string;
  altText: string | null;
  sortOrder: number;
}

export interface AdminProduct {
  id: number;
  name: string;
  description: string;
  price: number;
  isActive: boolean;
  variants: AdminProductVariant[];
  images: AdminProductImage[];
}

export interface ProductWritePayload {
  name: string;
  description: string;
  price: number;
  isActive: boolean;
}

/** A delivery city as seen by the seller: hidden cities are included. */
export interface AdminCity {
  id: number;
  governorate: string;
  name: string;
  sortOrder: number;
  isEnabled: boolean;
}

export interface VariantWritePayload {
  name: string;
  isActive: boolean;
  sortOrder: number;
}

