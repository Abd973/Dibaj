import type { OrderLinePayload } from './order';

/**
 * One abandoned order form: it has a valid phone, so the seller can call the
 * customer, but no order was submitted. It is not an order and has no totals.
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
  updatedAt: string;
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
