import { useState } from 'react';
import { api } from '../../lib/api';
import { useApiData } from '../../lib/useApiData';
import { formatDateTime, formatPrice } from '../../lib/format';
import { orderStatusLabels } from '../../lib/orderStatus';
import OrderDetailView from './OrderDetailView';

export default function OrdersPanel() {
  const orders = useApiData(api.listOrders);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  if (selectedId !== null) {
    return (
      <OrderDetailView
        orderId={selectedId}
        onBack={() => setSelectedId(null)}
        onChanged={orders.reload}
      />
    );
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

      {orders.data && orders.data.length === 0 && (
        <p className="admin-muted">لا توجد طلبات بعد. ستظهر هنا فور وصول أول طلب.</p>
      )}

      {orders.data && orders.data.length > 0 && (
        <ul className="admin-list">
          {orders.data.map((order) => (
            <li key={order.id} className="admin-list__item order-row">
              <div className="order-row__main">
                <p className="order-row__ref" dir="ltr">
                  {order.orderReference}
                </p>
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
                <button
                  type="button"
                  className="btn btn--outline"
                  onClick={() => setSelectedId(order.id)}
                >
                  التفاصيل
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
