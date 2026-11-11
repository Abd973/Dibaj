import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from '../../lib/api';
import { useApiData } from '../../lib/useApiData';
import { formatDateTime, formatPrice } from '../../lib/format';
import { orderStatuses, orderStatusLabels } from '../../lib/orderStatus';
import type { OrderStatus } from '../../types/order';

interface OrderDetailViewProps {
  orderId: number;
  onBack: () => void;
  onChanged: () => void;
}

/** One order: customer and delivery details, the priced items, and its status. */
export default function OrderDetailView({ orderId, onBack, onChanged }: OrderDetailViewProps) {
  const loadOrder = useCallback(() => api.getOrder(orderId), [orderId]);
  const order = useApiData(loadOrder);
  const [draftStatus, setDraftStatus] = useState<OrderStatus | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<'address' | 'notes' | null>(null);
  const copyResetTimer = useRef<number | null>(null);

  // Clear a pending "copied" reset so it cannot fire after the view unmounts.
  useEffect(
    () => () => {
      if (copyResetTimer.current !== null) {
        window.clearTimeout(copyResetTimer.current);
      }
    },
    [],
  );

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

  /** Show «تم النسخ» next to one block for two seconds. */
  function markCopied(field: 'address' | 'notes') {
    setCopiedField(field);
    if (copyResetTimer.current !== null) {
      window.clearTimeout(copyResetTimer.current);
    }
    copyResetTimer.current = window.setTimeout(() => setCopiedField(null), 2000);
  }

  /**
   * The seller pastes the free-text address into the shipping company's form,
   * which already has separate governorate/city fields, so copy exactly the
   * «العنوان بالتفصيل» value and nothing else.
   */
  async function copyAddress() {
    if (!order.data) {
      return;
    }
    try {
      await navigator.clipboard.writeText(order.data.deliveryAddress);
      setActionError(null);
      markCopied('address');
    } catch {
      setActionError('تعذر النسخ من المتصفح. يمكنك تحديد العنوان ونسخه يدويًا.');
    }
  }

  /** The optional customer note is copied verbatim, the same way as the address. */
  async function copyNotes() {
    const notes = order.data?.notes;
    if (!notes) {
      return;
    }
    try {
      await navigator.clipboard.writeText(notes);
      setActionError(null);
      markCopied('notes');
    } catch {
      setActionError('تعذر النسخ من المتصفح. يمكنك تحديد الملاحظات ونسخها يدويًا.');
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
              <div className="order-detail__block-head">
                <h3 className="order-detail__label">عنوان التوصيل</h3>
                <button
                  type="button"
                  className="btn btn--ghost order-detail__copy"
                  onClick={copyAddress}
                >
                  {copiedField === 'address' ? 'تم النسخ ✓' : 'نسخ العنوان'}
                </button>
                <span className="visually-hidden" role="status">
                  {copiedField === 'address' ? 'تم نسخ العنوان.' : ''}
                </span>
              </div>
              <p>{order.data.governorate}</p>
              <p>{order.data.city}</p>
              <p>{order.data.deliveryAddress}</p>
            </div>

            {order.data.notes && (
              <div className="order-detail__block">
                <div className="order-detail__block-head">
                  <h3 className="order-detail__label">ملاحظات العميل</h3>
                  <button
                    type="button"
                    className="btn btn--ghost order-detail__copy"
                    onClick={copyNotes}
                  >
                    {copiedField === 'notes' ? 'تم النسخ ✓' : 'نسخ الملاحظات'}
                  </button>
                  <span className="visually-hidden" role="status">
                    {copiedField === 'notes' ? 'تم نسخ الملاحظات.' : ''}
                  </span>
                </div>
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
