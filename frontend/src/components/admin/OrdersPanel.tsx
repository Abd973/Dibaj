import { useState } from 'react';
import { api, ApiError } from '../../lib/api';
import { useApiData } from '../../lib/useApiData';
import { formatDateTime, formatPrice } from '../../lib/format';
import { leadTagLabels, leadTags } from '../../lib/leadTag';
import { orderStatusLabels, orderStatuses } from '../../lib/orderStatus';
import type { CheckoutLead, LeadTag } from '../../types/lead';
import type { OrderStatus, OrderSummary } from '../../types/order';
import LeadDetailView from './LeadDetailView';
import OrderDetailView from './OrderDetailView';
import PushToggle from './PushToggle';

/**
 * One row in the orders page: a submitted order or an incomplete form (a valid
 * phone was entered but the customer never pressed «إرسال الطلب»). Both are
 * listed together; each kind keeps its own record and detail view.
 */
type FeedItem =
  | {
      kind: 'order';
      key: string;
      createdAt: string;
      source: string | null;
      order: OrderSummary;
    }
  | {
      kind: 'lead';
      key: string;
      createdAt: string;
      source: string | null;
      lead: CheckoutLead;
    };

/** Fetches both lists and merges them newest first. */
async function loadOrderFeed(): Promise<FeedItem[]> {
  const [orders, leads] = await Promise.all([api.listOrders(), api.listLeads()]);
  const items: FeedItem[] = [
    ...orders.map(
      (order): FeedItem => ({
        kind: 'order',
        key: `order-${order.id}`,
        createdAt: order.createdAt,
        source: order.source,
        order,
      }),
    ),
    ...leads.map(
      (lead): FeedItem => ({
        kind: 'lead',
        key: `lead-${lead.id}`,
        createdAt: lead.createdAt,
        source: lead.source,
        lead,
      }),
    ),
  ];

  return items.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

/** `ALL` is the extra «الكل» chip; otherwise an order status or a lead tag. */
type FeedFilter = OrderStatus | LeadTag | 'ALL';

type Selection = { kind: 'order' | 'lead'; id: number };

export default function OrdersPanel() {
  const feed = useApiData(loadOrderFeed);
  /** `orders` shows submitted orders only; `incomplete` shows unsubmitted forms. */
  const [view, setView] = useState<'orders' | 'incomplete'>('orders');
  /** Opens on «جديد» (NEW) so the newest actionable orders are shown first. */
  const [statusFilter, setStatusFilter] = useState<FeedFilter>('NEW');
  /** `null` means every source; clicking the active chip clears it. */
  const [sourceFilter, setSourceFilter] = useState<string | null>(null);
  const [selected, setSelected] = useState<Selection | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmingKey, setConfirmingKey] = useState<string | null>(null);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);

  if (selected !== null) {
    return selected.kind === 'order' ? (
      <OrderDetailView
        orderId={selected.id}
        onBack={() => setSelected(null)}
        onChanged={feed.reload}
      />
    ) : (
      <LeadDetailView
        leadId={selected.id}
        onBack={() => setSelected(null)}
        onChanged={feed.reload}
      />
    );
  }

  // Filtering happens on the already-loaded list, so switching chips is instant
  // and does not call the API again.
  const allItems = feed.data ?? [];

  // The two views never mix: real orders stay clean, incomplete forms live
  // behind the button beside «تحديث».
  const viewItems = allItems.filter((item) =>
    view === 'orders' ? item.kind === 'order' : item.kind === 'lead',
  );

  // Every source present in the current view, e.g. `my-ad`.
  const sourceCounts = new Map<string, number>();
  for (const item of viewItems) {
    if (item.source) {
      sourceCounts.set(item.source, (sourceCounts.get(item.source) ?? 0) + 1);
    }
  }
  const sources = [...sourceCounts.keys()].sort();

  const matchesFilter = (item: FeedItem, filter: FeedFilter): boolean => {
    if (filter === 'ALL') {
      return true;
    }
    return item.kind === 'order'
      ? item.order.status === filter
      : item.lead.tag === filter;
  };

  const visibleItems = viewItems.filter((item) => {
    if (!matchesFilter(item, statusFilter)) {
      return false;
    }
    return sourceFilter === null || item.source === sourceFilter;
  });

  // Counts ignore the active filters, so every chip shows the real total.
  const countFor = (filter: FeedFilter) =>
    viewItems.filter((item) => matchesFilter(item, filter)).length;

  const incompleteCount = allItems.filter((item) => item.kind === 'lead').length;

  /** Switches between the orders list and the incomplete forms list. */
  function switchView() {
    const nextView = view === 'orders' ? 'incomplete' : 'orders';
    setView(nextView);
    // Entering orders shows «جديد» again; the incomplete view starts on «الكل».
    setStatusFilter(nextView === 'orders' ? 'NEW' : 'ALL');
    setSourceFilter(null);
    setConfirmingKey(null);
    setMessage(null);
    setActionError(null);
  }

  async function handleDelete(item: FeedItem) {
    setMessage(null);
    setActionError(null);
    setDeletingKey(item.key);

    try {
      if (item.kind === 'order') {
        await api.deleteOrder(item.order.id);
      } else {
        await api.deleteLead(item.lead.id);
      }
      setConfirmingKey(null);
      setMessage('تم حذف الطلب.');
      feed.reload();
    } catch (cause) {
      setConfirmingKey(null);
      setActionError(
        cause instanceof ApiError ? cause.message : 'تعذر حذف الطلب. يرجى المحاولة مرة أخرى.',
      );
    } finally {
      setDeletingKey(null);
    }
  }

  return (
    <section className="admin-card" aria-labelledby="orders-title">
      <div className="admin-card__head">
        <h2 id="orders-title" className="admin-card__title">
          {view === 'orders' ? 'الطلبات' : 'طلبات غير مكتملة'}
        </h2>
        <div className="admin-inline-row__actions">
          <button
            type="button"
            className="btn btn--outline"
            aria-pressed={view === 'incomplete'}
            onClick={switchView}
          >
            {view === 'orders'
              ? `طلبات غير مكتملة ${incompleteCount}`
              : 'رجوع للطلبات'}
          </button>
          <button type="button" className="btn btn--outline" onClick={feed.reload}>
            تحديث
          </button>
        </div>
      </div>

      {view === 'orders' && <PushToggle />}

      {feed.loading && (
        <p className="admin-muted" role="status">
          جارٍ تحميل الطلبات…
        </p>
      )}

      {feed.error && (
        <p className="field__error" role="alert">
          {feed.error}
        </p>
      )}

      {feed.data && viewItems.length > 0 && (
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

          {view === 'orders'
            ? orderStatuses.map((status) => (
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
              ))
            : leadTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className={
                    'order-filters__chip' +
                    (statusFilter === tag ? ' order-filters__chip--active' : '')
                  }
                  aria-pressed={statusFilter === tag}
                  onClick={() => setStatusFilter(tag)}
                >
                  {leadTagLabels[tag]}
                  <span className="order-filters__count">{countFor(tag)}</span>
                </button>
              ))}
        </div>
      )}

      {/* One chip per source present in the list, e.g. `my-ad`. */}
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

      {feed.data && viewItems.length === 0 && (
        <p className="admin-muted">
          {view === 'orders'
            ? 'لا توجد طلبات بعد. ستظهر هنا فور وصول أول طلب.'
            : 'لا توجد طلبات غير مكتملة حاليًا. يظهر هنا أي عميل يدخل رقم هاتف صحيحًا دون إرسال الطلب.'}
        </p>
      )}

      {viewItems.length > 0 && visibleItems.length === 0 && (
        <p className="admin-muted">لا توجد طلبات مطابقة للتصفية.</p>
      )}

      {visibleItems.length > 0 && (
        <ul className="admin-list">
          {visibleItems.map((item) => {
            if (item.kind === 'order') {
              const { order } = item;
              return (
                <li key={item.key} className="admin-list__item order-row">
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
                          setConfirmingKey(null);
                          setSelected({ kind: 'order', id: order.id });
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
                          setConfirmingKey(item.key);
                        }}
                        disabled={deletingKey === item.key}
                      >
                        حذف
                      </button>
                    </div>
                  </div>

                  {confirmingKey === item.key && (
                    <div className="row-confirm" role="group" aria-label="تأكيد حذف الطلب">
                      <p className="row-confirm__text">
                        حذف الطلب <span dir="ltr">{order.orderReference}</span> نهائيًا؟ لا يمكن
                        التراجع عن هذا الإجراء.
                      </p>
                      <button
                        type="button"
                        className="btn btn--danger"
                        onClick={() => handleDelete(item)}
                        disabled={deletingKey === item.key}
                      >
                        {deletingKey === item.key ? 'جارٍ الحذف…' : 'نعم، احذف'}
                      </button>
                      <button
                        type="button"
                        className="btn btn--ghost"
                        onClick={() => setConfirmingKey(null)}
                        disabled={deletingKey === item.key}
                      >
                        إلغاء
                      </button>
                    </div>
                  )}
                </li>
              );
            }

            const { lead } = item;
            return (
              <li key={item.key} className="admin-list__item order-row">
                <div className="order-row__main">
                  {lead.source && (
                    <p className="order-source" dir="ltr">
                      المصدر: {lead.source}
                    </p>
                  )}
                  <p className="order-row__name">
                    <a
                      className="order-detail__phone"
                      href={`tel:${lead.customerPhone}`}
                      dir="ltr"
                    >
                      {lead.customerPhone}
                    </a>
                    {' · '}
                    {lead.customerName || 'بدون اسم'}
                  </p>
                  <p className="order-row__items">
                    {lead.productName ?? 'منتج غير معروف'}
                    {lead.itemsSummary ? ` — ${lead.itemsSummary}` : ''}
                  </p>
                  <p className="admin-muted">
                    {lead.governorate ? `${lead.governorate} · ` : ''}
                    {formatDateTime(lead.createdAt)}
                  </p>
                </div>

                <div className="order-row__side">
                  <span className={`status status--${lead.tag}`}>
                    {leadTagLabels[lead.tag]}
                  </span>
                  <div className="admin-inline-row__actions">
                    <button
                      type="button"
                      className="btn btn--outline"
                      onClick={() => {
                        setConfirmingKey(null);
                        setSelected({ kind: 'lead', id: lead.id });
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
                        setConfirmingKey(item.key);
                      }}
                      disabled={deletingKey === item.key}
                    >
                      حذف
                    </button>
                  </div>
                </div>

                {confirmingKey === item.key && (
                  <div className="row-confirm" role="group" aria-label="تأكيد حذف الطلب">
                    <p className="row-confirm__text">
                      حذف الطلب غير المكتمل <span dir="ltr">{lead.customerPhone}</span>؟ لن يظهر
                      في القائمة بعد ذلك.
                    </p>
                    <button
                      type="button"
                      className="btn btn--danger"
                      onClick={() => handleDelete(item)}
                      disabled={deletingKey === item.key}
                    >
                      {deletingKey === item.key ? 'جارٍ الحذف…' : 'نعم، احذف'}
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost"
                      onClick={() => setConfirmingKey(null)}
                      disabled={deletingKey === item.key}
                    >
                      إلغاء
                    </button>
                  </div>
                )}
              </li>
            );
          })}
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
