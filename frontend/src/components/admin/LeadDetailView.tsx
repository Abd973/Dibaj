import { useCallback, useState } from 'react';
import { api, ApiError } from '../../lib/api';
import { useApiData } from '../../lib/useApiData';
import { formatDateTime } from '../../lib/format';
import { leadTagLabels, leadTags } from '../../lib/leadTag';
import type { LeadTag } from '../../types/lead';

interface LeadDetailViewProps {
  leadId: number;
  onBack: () => void;
  /** Lets the orders list refresh its tags after a change. */
  onChanged: () => void;
}

/**
 * One incomplete form: the customer, any delivery fields filled so far, the
 * chosen colours, and the «غير مكتمل» / «مكتمل» tag. No prices or totals exist
 * because no order was submitted.
 */
export default function LeadDetailView({ leadId, onBack, onChanged }: LeadDetailViewProps) {
  const loadLead = useCallback(() => api.getLead(leadId), [leadId]);
  const lead = useApiData(loadLead);
  const [savingTag, setSavingTag] = useState<LeadTag | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function changeTag(next: LeadTag) {
    if (savingTag !== null || next === lead.data?.tag) {
      return;
    }

    setSavingTag(next);
    setMessage(null);
    setActionError(null);
    try {
      await api.updateLeadTag(leadId, next);
      setMessage('تم تحديث وسم الطلب.');
      lead.reload();
      onChanged();
    } catch (cause) {
      setActionError(
        cause instanceof ApiError ? cause.message : 'تعذر تحديث الوسم. يرجى المحاولة مرة أخرى.',
      );
    } finally {
      setSavingTag(null);
    }
  }

  const delivery = lead.data
    ? [
        lead.data.governorate && { label: 'المحافظة', value: lead.data.governorate },
        lead.data.city && { label: 'المدينة أو المركز', value: lead.data.city },
        lead.data.deliveryAddress && { label: 'العنوان بالتفصيل', value: lead.data.deliveryAddress },
      ].filter((entry): entry is { label: string; value: string } => Boolean(entry))
    : [];

  return (
    <section className="admin-card" aria-labelledby="lead-detail-title">
      <div className="admin-card__head">
        <button type="button" className="btn btn--outline" onClick={onBack}>
          رجوع للطلبات
        </button>
        <button type="button" className="btn btn--outline" onClick={lead.reload}>
          تحديث
        </button>
      </div>

      {lead.loading && (
        <p className="admin-muted" role="status">
          جارٍ تحميل الطلب غير المكتمل…
        </p>
      )}

      {lead.error && (
        <p className="field__error" role="alert">
          {lead.error}
        </p>
      )}

      {lead.data && (
        <>
          <div className="order-detail__head">
            <h2 id="lead-detail-title" className="admin-card__title">
              طلب غير مكتمل
            </h2>
            <span className={`status status--${lead.data.tag}`}>
              {leadTagLabels[lead.data.tag]}
            </span>
          </div>
          <p className="admin-muted">
            {formatDateTime(lead.data.createdAt)} · آخر تحديث: {formatDateTime(lead.data.updatedAt)}
          </p>
          {lead.data.source && (
            <p className="admin-muted" dir="ltr">
              المصدر: {lead.data.source}
            </p>
          )}

          <div className="order-detail__grid">
            <div className="order-detail__block">
              <h3 className="order-detail__label">بيانات العميل</h3>
              <p>{lead.data.customerName || 'بدون اسم'}</p>
              <p dir="ltr">
                <a className="order-detail__phone" href={`tel:${lead.data.customerPhone}`}>
                  {lead.data.customerPhone}
                </a>
              </p>
            </div>

            <div className="order-detail__block">
              <h3 className="order-detail__label">عنوان التوصيل</h3>
              {delivery.length > 0 ? (
                delivery.map((entry) => (
                  <p key={entry.label}>
                    {entry.value}
                    <span className="visually-hidden"> ({entry.label})</span>
                  </p>
                ))
              ) : (
                <p className="admin-muted">لم تُدخل بيانات التوصيل بعد.</p>
              )}
            </div>
          </div>

          {lead.data.items.length === 0 ? (
            <p className="admin-muted">لم تُحدد الألوان أو الكميات بعد.</p>
          ) : (
            <div className="order-detail__table-wrapper">
              <table className="order-detail__table">
                <thead>
                  <tr>
                    <th scope="col">المنتج</th>
                    <th scope="col">اللون</th>
                    <th scope="col">الكمية</th>
                  </tr>
                </thead>
                <tbody>
                  {lead.data.items.map((item, index) => (
                    <tr key={index}>
                      <td>{lead.data?.productName ?? 'منتج غير معروف'}</td>
                      <td>{item.variantName ?? '—'}</td>
                      <td>{item.quantity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="order-detail__status">
            <span className="field__label">وسم الطلب</span>
            <div className="order-detail__status-row" role="group" aria-label="وسم الطلب">
              {leadTags.map((item) => {
                const active = lead.data?.tag === item;
                return (
                  <button
                    key={item}
                    type="button"
                    className={'btn ' + (active ? 'btn--primary' : 'btn--outline')}
                    aria-pressed={active}
                    disabled={savingTag !== null}
                    onClick={() => changeTag(item)}
                  >
                    {savingTag === item ? 'جارٍ الحفظ…' : leadTagLabels[item]}
                  </button>
                );
              })}
            </div>
            {savingTag !== null && (
              <p className="visually-hidden" role="status">
                جارٍ حفظ الوسم…
              </p>
            )}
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
