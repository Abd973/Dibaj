export type OrderStatus =
  | 'NEW'
  | 'CONTACTING'
  | 'CONFIRMED'
  | 'RECEIVED'
  | 'REJECTED'
  | 'NO_SHOW';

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
  /** Optional code from the link the order came through (`?src=`). */
  source: string | null;
  customerName: string;
  customerPhone: string;
  governorate: string;
  total: number;
  status: OrderStatus;
  createdAt: string;
  /** e.g. "أحمر × 1، بيج × 2" so the seller sees the colours without opening it. */
  itemsSummary: string;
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
  /** Optional code from the link the order came through (`?src=`). */
  source: string | null;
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

/** One chosen colour and how many pieces of it. */
export interface OrderLinePayload {
  variantId: number | null;
  quantity: number;
}

/** What the browser sends. Prices and totals are recalculated by the server. */
export interface PlaceOrderPayload {
  productId: number;
  /** One entry per chosen colour; a product without colours sends a single line. */
  items: OrderLinePayload[];
  customerName: string;
  customerPhone: string;
  customerPhoneAlt: string | null;
  governorate: string;
  city: string;
  deliveryAddress: string;
  notes: string | null;
  /** Link attribution captured from `?src=`; the server validates it. */
  source: string | null;
  /**
   * The form's checkout id, so an already-saved lead becomes CONVERTED instead
   * of staying in the «طلبات غير مكتملة» list.
   */
  checkoutId?: string;
}

export interface OrderConfirmation {
  orderReference: string;
}
