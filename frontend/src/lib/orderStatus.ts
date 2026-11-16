import type { OrderStatus } from '../types/order';

/** Statuses the admin may pick, in workflow order. */
export const orderStatuses: OrderStatus[] = [
  'NEW',
  'CONTACTING',
  'CONFIRMED',
  'RECEIVED',
  'REJECTED',
  'NO_SHOW',
];

export const orderStatusLabels: Record<OrderStatus, string> = {
  NEW: 'جديد',
  CONTACTING: 'قيد الاتصال',
  CONFIRMED: 'مؤكد',
  RECEIVED: 'تم الاستلام',
  REJECTED: 'رفض بعد المعاينة',
  NO_SHOW: 'لم يقابل المندوب',
};
