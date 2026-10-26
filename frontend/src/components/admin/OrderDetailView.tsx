import { useCallback, useState } from 'react';
import { api, ApiError } from '../../lib/api';
import { useApiData } from '../../lib/useApiData';
import { formatDateTime, formatPrice } from '../../lib/format';
import { orderStatuses, orderStatusLabels } from '../../lib/orderStatus';
import type { OrderDetail, OrderStatus } from '../../types/order';

interface OrderDetailViewProps {
  orderId: number;
  onBack: () => void;
  onChanged: () => void;
}

/** Text the seller can paste into the shipping company's own system. */
function shippingSummary(order: OrderDetail): string {
  const products = order.items
    .map((item) =>
      [item.productName, item.variantName, `× ${item.quantity}`].filter(Boolean).join(' - '),
    )
    .join('\n');

  return [
    `طلب: ${order.orderReference}`,
    `الاسم: ${order.customerName}`,
    `الهاتف: ${order.customerPhone}${order.customerPhoneAlt ? ` / ${order.customerPhoneAlt}` : ''}`,
    `المحافظة: ${order.governorate}`,
    `المدينة: ${order.city}`,
    `العنوان: ${order.deliveryAddress}`,
    `المنتجات: ${products}`,
    `الإجمالي: ${order.total} ج.م (الشحن ${order.shippingFee} + المنتجات ${order.subtotal})`,
    order.notes ? `ملاحظات: ${order.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export default function OrderDetailView({ orderId, onBack, onChanged }: OrderDetailViewProps) {
  const loadOrder = useCallback(() => api.getOrder(orderId), [orderId]);
  const order = useApiData(loadOrder);
  const [draftStatus, setDraftStatus] = useState<OrderStatus | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Derived during render: the select follows the saved status until edited.
  const status = draftStatus ?? order.data?.status ?? 'NEW';

  async function saveStatus() {
    if (saving) {
      return;
    }
    setSaving(true);
    setMessage(null);
    setActionError(null);
    try {
      await api.updateOrderStatus(orderId, status);
      setMessage('تم تحديث حالة الطلب.');
      setDraftStatus(null);
      order.reload();
      onChanged();
    } catch (cause) {
      setActionError(
        cause instanceof ApiError ? cause.message : 'تعذر تحديث الحالة. يرجى المحاولة مرة أخرى.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function copyForShipping() {
    if (!order.data) {
      return;
    }
    try {
      await navigator.clipboard.writeText(shippingSummary(order.data));
      setMessage('تم نسخ بيانات الطلب لاستخدامها في منصة الشحن.');
    } catch {
      setActionError('تعذر النسخ من المتصفح. يمكنك تحديد البيانات ونسخها يدويًا.');
    }
  }

  return (
    <section className="admin-card" aria-labelledby="order-detail-title">
      <div className="admin-card__head">
        <button type="button" className="btn btn--outline" onClick={onBack}>
          رجوع للطلبات
        </button>
        <button type="button" className="btn btn--outline" onClick={order.reload}>
          تحديث
        </button>
      </div>

      {order.loading && (
        <p className="admin-muted" role="status">
          جارٍ تحميل تفاصيل الطلب…
        </p>
      )}

      {order.error && (
        <p className="field__error" role="alert">
          {order.error}
        </p>
      )}

      {order.data && (
        <>
          <div className="order-detail__head">
            <h2 id="order-detail-title" className="admin-card__title" dir="ltr">
              {order.data.orderReference}
            </h2>
            <span className={`status status--${order.data.status}`}>
              {orderStatusLabels[order.data.status]}
            </span>
          </div>
          <p className="admin-muted">{formatDateTime(order.data.createdAt)}</p>

          <div className="order-detail__grid">
            <div className="order-detail__block">
              <h3 className="order-detail__label">بيانات العميل</h3>
              <p>{order.data.customerName}</p>
              <p dir="ltr">
                <a className="order-detail__phone" href={`tel:${order.data.customerPhone}`}>
                  {order.data.customerPhone}
                </a>
                {order.data.customerPhoneAlt && (
                  <>
                    {' / '}
                    <a className="order-detail__phone" href={`tel:${order.data.customerPhoneAlt}`}>
                      {order.data.customerPhoneAlt}
                    </a>
                  </>
                )}
              </p>
            </div>

            <div className="order-detail__block">
              <h3 className="order-detail__label">عنوان التوصيل</h3>
              <p>{order.data.governorate}</p>
              <p>{order.data.city}</p>
              <p>{order.data.deliveryAddress}</p>
            </div>

            {order.data.notes && (
              <div className="order-detail__block">
                <h3 className="order-detail__label">ملاحظات العميل</h3>
                <p>{order.data.notes}</p>
              </div>
            )}
          </div>

          <div className="order-detail__table-wrapper">
            <table className="order-detail__table">
              <thead>
                <tr>
                  <th scope="col">المنتج</th>
                  <th scope="col">اللون</th>
                  <th scope="col">سعر الوحدة</th>
                  <th scope="col">الكمية</th>
                  <th scope="col">الإجمالي</th>
                </tr>
              </thead>
              <tbody>
                {order.data.items.map((item, index) => (
                  <tr key={index}>
                    <td>{item.productName}</td>
                    <td>{item.variantName ?? '—'}</td>
                    <td>{formatPrice(item.unitPrice)}</td>
                    <td>{item.quantity}</td>
                    <td>{formatPrice(item.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="order-detail__totals">
            <div>
              <span>المنتجات</span>
              <span>{formatPrice(order.data.subtotal)}</span>
            </div>
            <div>
              <span>الشحن</span>
              <span>{formatPrice(order.data.shippingFee)}</span>
            </div>
            <div className="order-detail__totals-grand">
              <span>الإجمالي</span>
              <span>{formatPrice(order.data.total)}</span>
            </div>
          </div>

          <div className="order-detail__actions">
            <button type="button" className="btn btn--outline" onClick={copyForShipping}>
              نسخ بيانات الشحن
            </button>
          </div>

          <div className="order-detail__status">
            <label className="field__label" htmlFor="order-status">
              حالة الطلب
            </label>
            <div className="order-detail__status-row">
              <select
                id="order-status"
                className="field__input"
                value={status}
                onChange={(event) => setDraftStatus(event.target.value as OrderStatus)}
              >
                {orderStatuses.map((status) => (
                  <option key={status} value={status}>
                    {orderStatusLabels[status]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn--primary"
                onClick={saveStatus}
                disabled={saving}
              >
                {saving ? 'جارٍ الحفظ…' : 'حفظ الحالة'}
              </button>
            </div>
          </div>

          {message && (
            <p className="admin-success" role="status">
              {message}
            </p>
          )}
          {actionError && (
            <p className="field__error" role="alert">
              {actionError}
            </p>
          )}
        </>
      )}
    </section>
  );
}
