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

export interface VariantWritePayload {
  name: string;
  isActive: boolean;
  sortOrder: number;
}

