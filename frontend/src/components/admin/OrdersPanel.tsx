import { useState } from 'react';
import { api, ApiError } from '../../lib/api';
import { useApiData } from '../../lib/useApiData';
import { formatDateTime, formatPrice } from '../../lib/format';
import { orderStatusLabels, orderStatuses } from '../../lib/orderStatus';
import type { OrderStatus } from '../../types/order';
import OrderDetailView from './OrderDetailView';

/** `ALL` is the extra «الكل» chip; otherwise an order must match this status. */
type StatusFilter = OrderStatus | 'ALL';

export default function OrdersPanel() {
  const orders = useApiData(api.listOrders);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  /** `null` means every source; clicking the active chip clears it. */
  const [sourceFilter, setSourceFilter] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  if (selectedId !== null) {
    return (
      <OrderDetailView
        orderId={selectedId}
        onBack={() => setSelectedId(null)}
        onChanged={orders.reload}
      />
    );
  }

  // Filtering happens on the already-loaded list, so switching chips is instant
  // and does not call the API again.
  const allOrders = orders.data ?? [];

  // Every source present in the loaded orders, e.g. `my-ad`.
  const sourceCounts = new Map<string, number>();
  for (const order of allOrders) {
    if (order.source) {
      sourceCounts.set(order.source, (sourceCounts.get(order.source) ?? 0) + 1);
    }
  }
  const sources = [...sourceCounts.keys()].sort();

  const visibleOrders = allOrders.filter((order) => {
    if (statusFilter !== 'ALL' && order.status !== statusFilter) {
      return false;
    }
    return sourceFilter === null || order.source === sourceFilter;
  });

  // Counts ignore the active filters, so every chip shows the real total.
  const countFor = (status: StatusFilter) =>
    allOrders.filter((order) => status === 'ALL' || order.status === status).length;

  async function handleDeleteOrder(id: number) {
    setMessage(null);
    setActionError(null);
    setDeletingId(id);

    try {
      await api.deleteOrder(id);
      setConfirmingId(null);
      setMessage('تم حذف الطلب.');
      orders.reload();
    } catch (cause) {
      setConfirmingId(null);
      setActionError(
        cause instanceof ApiError ? cause.message : 'تعذر حذف الطلب. يرجى المحاولة مرة أخرى.',
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="admin-card" aria-labelledby="orders-title">
      <div className="admin-card__head">
        <h2 id="orders-title" className="admin-card__title">
          الطلبات
        </h2>
        <button type="button" className="btn btn--outline" onClick={orders.reload}>
          تحديث
        </button>
      </div>

      {orders.loading && (
        <p className="admin-muted" role="status">
          جارٍ تحميل الطلبات…
        </p>
      )}

      {orders.error && (
        <p className="field__error" role="alert">
          {orders.error}
        </p>
      )}

      {orders.data && orders.data.length > 0 && (
        <div className="order-filters" role="group" aria-label="تصفية الطلبات حسب الحالة">
          <button
            type="button"
            className={
              'order-filters__chip' +
              (statusFilter === 'ALL' ? ' order-filters__chip--active' : '')
            }
            aria-pressed={statusFilter === 'ALL'}
            onClick={() => setStatusFilter('ALL')}
          >
            الكل
            <span className="order-filters__count">{countFor('ALL')}</span>
          </button>

          {orderStatuses.map((status) => (
            <button
              key={status}
              type="button"
              className={
                'order-filters__chip' +
                (statusFilter === status ? ' order-filters__chip--active' : '')
              }
              aria-pressed={statusFilter === status}
              onClick={() => setStatusFilter(status)}
            >
              {orderStatusLabels[status]}
              <span className="order-filters__count">{countFor(status)}</span>
            </button>
          ))}
        </div>
      )}

      {/* One chip per source present in the orders, e.g. `my-ad`. */}
      {sources.length > 0 && (
        <div className="order-filters" role="group" aria-label="تصفية الطلبات حسب المصدر">
          {sources.map((source) => {
            const active = sourceFilter === source;
            return (
              <button
                key={source}
                type="button"
                className={
                  'order-filters__chip' +
                  (active ? ' order-filters__chip--active' : '')
                }
                aria-pressed={active}
                title={active ? 'إلغاء التصفية' : `عرض طلبات ${source} فقط`}
                onClick={() => setSourceFilter(active ? null : source)}
              >
                <span dir="ltr">{source}</span>
                <span className="order-filters__count">{sourceCounts.get(source) ?? 0}</span>
              </button>
            );
          })}
        </div>
      )}

      {orders.data && orders.data.length === 0 && (
        <p className="admin-muted">لا توجد طلبات بعد. ستظهر هنا فور وصول أول طلب.</p>
      )}

      {orders.data && orders.data.length > 0 && visibleOrders.length === 0 && (
        <p className="admin-muted">لا توجد طلبات مطابقة للتصفية.</p>
      )}

      {visibleOrders.length > 0 && (
        <ul className="admin-list">
          {visibleOrders.map((order) => (
            <li key={order.id} className="admin-list__item order-row">
              <div className="order-row__main">
                <p className="order-row__ref" dir="ltr">
                  {order.orderReference}
                </p>
                {order.source && (
                  <p className="order-source" dir="ltr">
                    المصدر: {order.source}
                  </p>
                )}
                <p className="order-row__name">
                  {order.customerName} · <span dir="ltr">{order.customerPhone}</span>
                </p>
                {order.itemsSummary && (
                  <p className="order-row__items">{order.itemsSummary}</p>
                )}
                <p className="admin-muted">
                  {order.governorate} · {formatDateTime(order.createdAt)}
                </p>
              </div>

              <div className="order-row__side">
                <span className={`status status--${order.status}`}>
                  {orderStatusLabels[order.status]}
                </span>
                <span className="order-row__total">{formatPrice(order.total)}</span>
                <div className="admin-inline-row__actions">
                  <button
                    type="button"
                    className="btn btn--outline"
                    onClick={() => {
                      setConfirmingId(null);
                      setSelectedId(order.id);
                    }}
                  >
                    التفاصيل
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={() => {
                      setActionError(null);
                      setMessage(null);
                      setConfirmingId(order.id);
                    }}
                    disabled={deletingId === order.id}
                  >
                    حذف
                  </button>
                </div>
              </div>

              {confirmingId === order.id && (
                <div className="row-confirm" role="group" aria-label="تأكيد حذف الطلب">
                  <p className="row-confirm__text">
                    حذف الطلب <span dir="ltr">{order.orderReference}</span> نهائيًا؟ لا يمكن
                    التراجع عن هذا الإجراء.
                  </p>
                  <button
                    type="button"
                    className="btn btn--danger"
                    onClick={() => handleDeleteOrder(order.id)}
                    disabled={deletingId === order.id}
                  >
                    {deletingId === order.id ? 'جارٍ الحذف…' : 'نعم، احذف'}
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={() => setConfirmingId(null)}
                    disabled={deletingId === order.id}
                  >
                    إلغاء
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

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
    </section>
  );
}
