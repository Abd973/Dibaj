import type { OrderLinePayload } from './order';

/** Seller-visible tag on an incomplete form shown in the orders list. */
export type LeadTag = 'INCOMPLETE' | 'COMPLETED';

/**
 * One abandoned order form: it has a valid phone, so the seller can call the
 * customer, but no order was submitted. It is listed inside «الطلبات» with a
 * «غير مكتمل» / «مكتمل» tag and never has prices or totals.
 */
export interface CheckoutLead {
  id: number;
  customerPhone: string;
  customerName: string | null;
  productName: string | null;
  /** e.g. "أحمر × 2، بيج × 1", snapshotted when the lead was saved. */
  itemsSummary: string;
  governorate: string;
  city: string;
  deliveryAddress: string;
  /** Link that brought the visitor in (`?src=`), if any; not required for a lead. */
  source: string | null;
  tag: LeadTag;
  createdAt: string;
  updatedAt: string;
}

/** One chosen colour on an incomplete form. */
export interface LeadItem {
  variantName: string | null;
  quantity: number;
}

/** The read-only details of an incomplete form (no prices or totals). */
export interface CheckoutLeadDetail extends Omit<CheckoutLead, 'itemsSummary'> {
  items: LeadItem[];
}

/** What the browser sends while the customer fills in the form. */
export interface SaveLeadPayload {
  /** One random id per form, so repeated saves update one row. */
  checkoutId: string;
  productId: number;
  items: OrderLinePayload[];
  customerName: string;
  customerPhone: string;
  governorate: string;
  city: string;
  deliveryAddress: string;
  source: string | null;
}
