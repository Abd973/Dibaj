import { useState } from 'react';
import type { FormEvent } from 'react';
import { api, ApiError } from '../../lib/api';
import { useApiData } from '../../lib/useApiData';

export default function SettingsPanel() {
  const settings = useApiData(api.getFreeShippingThreshold);
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Derived during render so a reload updates the field, typing still wins.
  const minItems = draft ?? (settings.data ? String(settings.data.minItems) : '');

  async function save(event: FormEvent) {
    event.preventDefault();
    const value = Number(minItems);
    if (!Number.isInteger(value) || value < 0) {
      setError('أدخل عددًا صحيحًا (0 لتعطيل العرض).');
      return;
    }

    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      await api.updateFreeShippingThreshold(value);
      setDraft(String(value));
      setMessage(
        value === 0
          ? 'تم تعطيل الشحن المجاني.'
          : `سيصبح الشحن مجانيًا عند طلب ${value} قطع أو أكثر.`,
      );
      settings.reload();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'تعذر حفظ الإعداد.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="admin-card" aria-labelledby="settings-title">
      <div className="admin-card__head">
        <h2 id="settings-title" className="admin-card__title">
          الإعدادات
        </h2>
      </div>

      {settings.loading && (
        <p className="admin-muted" role="status">
          جارٍ تحميل الإعدادات…
        </p>
      )}

      {settings.error && (
        <p className="field__error" role="alert">
          {settings.error}
        </p>
      )}

      {settings.data && (
        <form className="admin-form" onSubmit={save} noValidate>
          <div className="field">
            <label className="field__label" htmlFor="free-shipping-threshold">
              الحد الأدنى لعدد القطع للشحن المجاني
            </label>
            <input
              id="free-shipping-threshold"
              className="field__input field__input--short"
              type="number"
              inputMode="numeric"
              dir="ltr"
              min="0"
              step="1"
              value={minItems}
              onChange={(event) => setDraft(event.target.value)}
            />
            <p className="admin-muted">
              القيمة الحالية: {settings.data.minItems === 0 ? 'معطّل' : `${settings.data.minItems} قطع`}. استخدم 0
              لتعطيل العرض.
            </p>
          </div>

          {error && (
            <p className="field__error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? 'جارٍ الحفظ…' : 'حفظ الإعداد'}
          </button>

          {message && (
            <p className="admin-success" role="status">
              {message}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
