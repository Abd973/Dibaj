import { useState } from 'react';
import { api, ApiError } from '../../lib/api';
import { useApiData } from '../../lib/useApiData';
import { formatDateTime } from '../../lib/format';
import type { CheckoutLead } from '../../types/lead';

/** Where the customer got to, e.g. "القاهرة · مدينة نصر · شارع 9". */
function deliverySummary(lead: CheckoutLead): string {
  return [lead.governorate, lead.city, lead.deliveryAddress].filter(Boolean).join(' · ');
}

/**
 * Phone-first leads from order forms the customer filled in but did not submit.
 * They are not orders, so they have no total or status — only a callback.
 */
export default function LeadsPanel() {
  const leads = useApiData(api.listLeads);
  const [message, setMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [dismissingId, setDismissingId] = useState<number | null>(null);

  async function handleDismiss(id: number) {
    setMessage(null);
    setActionError(null);
    setDismissingId(id);

    try {
      await api.dismissLead(id);
      setConfirmingId(null);
      setMessage('تم إخفاء الطلب غير المكتمل.');
      leads.reload();
    } catch (cause) {
      setConfirmingId(null);
      setActionError(
        cause instanceof ApiError
          ? cause.message
          : 'تعذر إخفاء الطلب غير المكتمل. يرجى المحاولة مرة أخرى.',
      );
    } finally {
      setDismissingId(null);
    }
  }

  return (
    <section className="admin-card" aria-labelledby="leads-title">
      <div className="admin-card__head">
        <h2 id="leads-title" className="admin-card__title">
          طلبات غير مكتملة
        </h2>
        <button type="button" className="btn btn--outline" onClick={leads.reload}>
          تحديث
        </button>
      </div>

      <p className="admin-muted">
        أرقام هواتف أدخلها العملاء قبل إرسال الطلب. تواصل معهم لإتمام الطلب، ثم أخفِ
        الطلب من هنا.
      </p>

      {leads.loading && (
        <p className="admin-muted" role="status">
          جارٍ تحميل الطلبات غير المكتملة…
        </p>
      )}

      {leads.error && (
        <p className="field__error" role="alert">
          {leads.error}
        </p>
      )}

      {leads.data && leads.data.length === 0 && (
        <p className="admin-muted">
          لا توجد طلبات غير مكتملة حاليًا. يظهر هنا أي عميل يدخل رقم هاتف صحيحًا دون
          إرسال الطلب.
        </p>
      )}

      {leads.data && leads.data.length > 0 && (
        <ul className="admin-list">
          {leads.data.map((lead) => {
            const delivery = deliverySummary(lead);
            return (
              <li key={lead.id} className="admin-list__item order-row">
                <div className="order-row__main">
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

                  {lead.source && (
                    <p className="order-source" dir="ltr">
                      المصدر: {lead.source}
                    </p>
                  )}

                  <p className="order-row__items">
                    {lead.productName ?? 'منتج غير معروف'}
                    {lead.itemsSummary ? ` — ${lead.itemsSummary}` : ''}
                  </p>

                  {delivery && <p className="admin-muted">{delivery}</p>}

                  <p className="admin-muted">آخر تحديث: {formatDateTime(lead.updatedAt)}</p>
                </div>

                <div className="order-row__side">
                  <div className="admin-inline-row__actions">
                    <button
                      type="button"
                      className="btn btn--ghost"
                      onClick={() => {
                        setActionError(null);
                        setMessage(null);
                        setConfirmingId(lead.id);
                      }}
                      disabled={dismissingId === lead.id}
                    >
                      إخفاء
                    </button>
                  </div>
                </div>

                {confirmingId === lead.id && (
                  <div className="row-confirm" role="group" aria-label="تأكيد إخفاء الطلب">
                    <p className="row-confirm__text">
                      إخفاء هذا الطلب غير المكتمل؟ لن يظهر في القائمة بعد ذلك.
                    </p>
                    <button
                      type="button"
                      className="btn btn--danger"
                      onClick={() => handleDismiss(lead.id)}
                      disabled={dismissingId === lead.id}
                    >
                      {dismissingId === lead.id ? 'جارٍ الإخفاء…' : 'نعم، أخفِ'}
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost"
                      onClick={() => setConfirmingId(null)}
                      disabled={dismissingId === lead.id}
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
