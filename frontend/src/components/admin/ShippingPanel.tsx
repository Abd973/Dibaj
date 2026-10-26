import { useState } from 'react';
import { api, ApiError } from '../../lib/api';
import { useApiData } from '../../lib/useApiData';
import type { ShippingRate } from '../../types/order';

export default function ShippingPanel() {
  const rates = useApiData(api.listShippingRates);

  return (
    <section className="admin-card" aria-labelledby="shipping-title">
      <div className="admin-card__head">
        <h2 id="shipping-title" className="admin-card__title">
          أسعار الشحن
        </h2>
        <button type="button" className="btn btn--outline" onClick={rates.reload}>
          تحديث
        </button>
      </div>

      <p className="admin-muted">
        عدّل سعر الشحن لكل محافظة. أوقف المحافظة لعدم استقبال طلبات توصيل منها.
      </p>

      {rates.loading && (
        <p className="admin-muted" role="status">
          جارٍ تحميل أسعار الشحن…
        </p>
      )}

      {rates.error && (
        <p className="field__error" role="alert">
          {rates.error}
        </p>
      )}

      {rates.data && (
        <ul className="admin-list admin-list--compact">
          {rates.data.map((rate) => (
            <ShippingRow key={rate.id} rate={rate} onSaved={rates.reload} />
          ))}
        </ul>
      )}
    </section>
  );
}

function ShippingRow({ rate, onSaved }: { rate: ShippingRate; onSaved: () => void }) {
  const [fee, setFee] = useState(String(rate.fee));
  const [isEnabled, setIsEnabled] = useState(rate.isEnabled);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    const value = Number(fee);
    if (!Number.isFinite(value) || value < 0) {
      setError('أدخل سعرًا صحيحًا (0 أو أكثر).');
      return;
    }

    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      await api.updateShippingRate(rate.id, value, isEnabled);
      setMessage('تم الحفظ.');
      onSaved();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'تعذر حفظ سعر الشحن.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="admin-list__item shipping-row">
      <span className="shipping-row__name">{rate.governorate}</span>

      <div className="shipping-row__fields">
        <input
          className="field__input field__input--short"
          type="number"
          inputMode="decimal"
          dir="ltr"
          min="0"
          step="0.5"
          aria-label={`سعر الشحن لمحافظة ${rate.governorate}`}
          value={fee}
          onChange={(event) => setFee(event.target.value)}
        />
        <label className="admin-checkbox">
          <input
            type="checkbox"
            checked={isEnabled}
            onChange={(event) => setIsEnabled(event.target.checked)}
          />
          متاح
        </label>
        <button type="button" className="btn btn--outline" onClick={save} disabled={busy}>
          {busy ? 'جارٍ الحفظ…' : 'حفظ'}
        </button>
        {message && <span className="admin-success">{message}</span>}
        {error && (
          <span className="field__error" role="alert">
            {error}
          </span>
        )}
      </div>
    </li>
  );
}
