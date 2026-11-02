export type OrderStatus =
  | 'NEW'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED';

/** A governorate the seller delivers to, with its current fee. */
export interface ShippingRate {
  id: number;
  governorate: string;
  fee: number;
  isEnabled: boolean;
}

/**
 * A selectable delivery city (مركز/مدينة) under a governorate.
 * Reference data only — the shipping fee always comes from the governorate.
 */
export interface City {
  id: number;
  name: string;
}

export interface OrderSummary {
  id: number;
  orderReference: string;
  customerName: string;
  customerPhone: string;
  governorate: string;
  total: number;
  status: OrderStatus;
  createdAt: string;
}

export interface OrderItemDetail {
  productName: string;
  variantName: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderDetail {
  id: number;
  orderReference: string;
  customerName: string;
  customerPhone: string;
  customerPhoneAlt: string | null;
  governorate: string;
  city: string;
  deliveryAddress: string;
  notes: string | null;
  subtotal: number;
  shippingFee: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  items: OrderItemDetail[];
}

/** What the browser sends. Prices and totals are recalculated by the server. */
export interface PlaceOrderPayload {
  productId: number;
  variantId: number | null;
  quantity: number;
  customerName: string;
  customerPhone: string;
  customerPhoneAlt: string | null;
  governorate: string;
  city: string;
  deliveryAddress: string;
  notes: string | null;
}

export interface OrderConfirmation {
  orderReference: string;
}
