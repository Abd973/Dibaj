import { useCallback, useState } from 'react';
import type { FormEvent } from 'react';
import { api, ApiError } from '../../lib/api';
import { useApiData } from '../../lib/useApiData';
import type { AdminCity } from '../../types/admin';

/**
 * Seller-side management of the delivery-city list (مراكز ومدن).
 *
 * This list is what the order form offers under a governorate. It is reference
 * data: the delivery fee stays on the governorate (tab "الشحن") and is never
 * read from here, so editing a city cannot change a price.
 */
export default function CitiesPanel() {
  const rates = useApiData(api.listShippingRates);
  const [governorate, setGovernorate] = useState('');
  const [newName, setNewName] = useState('');
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Default to the first governorate so the tab opens with data on screen.
  const selected = governorate || rates.data?.[0]?.governorate || '';

  const loadCities = useCallback(
    () => (selected ? api.listAdminCities(selected) : Promise.resolve<AdminCity[]>([])),
    [selected],
  );
  const cities = useApiData(loadCities);
  const cityList = cities.data;

  async function add(event: FormEvent) {
    event.preventDefault();
    const name = newName.trim();
    if (!selected) {
      setAddError('اختر المحافظة أولًا.');
      return;
    }
    if (name.length < 2) {
      setAddError('اكتب اسم المدينة أو المركز.');
      return;
    }

    setAdding(true);
    setAddError(null);
    try {
      await api.createCity(selected, name);
      setNewName('');
      cities.reload();
    } catch (cause) {
      setAddError(cause instanceof ApiError ? cause.message : 'تعذر إضافة المدينة.');
    } finally {
      setAdding(false);
    }
  }

  return (
    <section className="admin-card" aria-labelledby="cities-title">
      <div className="admin-card__head">
        <h2 id="cities-title" className="admin-card__title">
          المدن والمراكز
        </h2>
        <button type="button" className="btn btn--outline" onClick={cities.reload}>
          تحديث
        </button>
      </div>

      <p className="admin-muted">
        هذه هي القائمة التي يختار منها العميل مدينته بعد اختيار المحافظة. سعر الشحن يُحدَّد
        للمحافظة نفسها في تبويب «الشحن» ولا يتأثر بأي تعديل هنا.
      </p>

      <div className="field">
        <label className="field__label" htmlFor="cities-governorate">
          المحافظة
        </label>
        <select
          id="cities-governorate"
          className="field__input"
          value={selected}
          disabled={!rates.data || rates.data.length === 0}
          onChange={(event) => {
            setGovernorate(event.target.value);
            setAddError(null);
            setNewName('');
          }}
        >
          {!rates.data && <option value="">جارٍ التحميل…</option>}
          {rates.data?.map((rate) => (
            <option key={rate.id} value={rate.governorate}>
              {rate.governorate}
            </option>
          ))}
        </select>
      </div>

      {rates.error && (
        <p className="field__error" role="alert">
          {rates.error}
        </p>
      )}

      {cities.loading && (
        <p className="admin-muted" role="status">
          جارٍ تحميل المدن…
        </p>
      )}

      {cities.error && (
        <p className="field__error" role="alert">
          {cities.error}
        </p>
      )}

      {cityList && cityList.length === 0 && (
        <p className="admin-muted">
          لا توجد مدن مسجلة لهذه المحافظة بعد. أضف أول مدينة من النموذج بالأسفل — ويمكن
          للعميل حتى ذلك الحين اختيار «غير ذلك» وكتابة اسم مدينته.
        </p>
      )}

      {cityList && cityList.length > 0 && (
        <>
          <p className="admin-muted">
            {cityList.length} مدينة · الترتيب هنا هو ترتيب ظهورها للعميل.
          </p>
          <ul className="admin-list admin-list--compact">
            {cityList.map((city, index) => (
              <CityRow
                key={city.id}
                city={city}
                isFirst={index === 0}
                isLast={index === cityList.length - 1}
                onChanged={cities.reload}
              />
            ))}
          </ul>
        </>
      )}

      <form className="admin-inline-form" onSubmit={add}>
        <div className="field">
          <label className="field__label" htmlFor="cities-new-name">
            إضافة مدينة / مركز
          </label>
          <input
            id="cities-new-name"
            className="field__input"
            type="text"
            maxLength={120}
            placeholder="مثال: العاشر من رمضان"
            value={newName}
            onChange={(event) => {
              setNewName(event.target.value);
              setAddError(null);
            }}
          />
        </div>
        <button type="submit" className="btn btn--primary" disabled={adding || !selected}>
          {adding ? 'جارٍ الإضافة…' : 'إضافة'}
        </button>
        {addError && (
          <span className="field__error" role="alert">
            {addError}
          </span>
        )}
      </form>
    </section>
  );
}

interface CityRowProps {
  city: AdminCity;
  isFirst: boolean;
  isLast: boolean;
  onChanged: () => void;
}

function CityRow({ city, isFirst, isLast, onChanged }: CityRowProps) {
  const [name, setName] = useState(city.name);
  const [isEnabled, setIsEnabled] = useState(city.isEnabled);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const dirty = name.trim() !== city.name || isEnabled !== city.isEnabled;

  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      await action();
      setMessage(success);
      onChanged();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'تعذر تنفيذ العملية.');
    } finally {
      setBusy(false);
    }
  }

  function save() {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError('اكتب اسم المدينة أو المركز.');
      return;
    }
    void run(() => api.updateCity(city.id, trimmed, isEnabled), 'تم الحفظ.');
  }

  function move(direction: 'up' | 'down') {
    void run(() => api.moveCity(city.id, direction), '');
  }

  function remove() {
    // Orders keep the city name as text, so deleting only affects the form list.
    if (!window.confirm(`حذف «${city.name}» من قائمة المدن؟ الطلبات السابقة لن تتأثر.`)) {
      return;
    }
    void run(() => api.deleteCity(city.id), '');
  }

  return (
    <li className="admin-list__item city-row">
      <input
        className="field__input"
        type="text"
        maxLength={120}
        aria-label={`اسم المدينة`}
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          setMessage(null);
          setError(null);
        }}
      />

      <label className="admin-checkbox">
        <input
          type="checkbox"
          checked={isEnabled}
          onChange={(event) => {
            setIsEnabled(event.target.checked);
            setMessage(null);
            setError(null);
          }}
        />
        ظاهر للعملاء
      </label>

      <div className="city-row__actions">
        <button
          type="button"
          className="btn btn--outline"
          aria-label={`تحريك ${city.name} لأعلى`}
          disabled={busy || isFirst}
          onClick={() => move('up')}
        >
          ↑
        </button>
        <button
          type="button"
          className="btn btn--outline"
          aria-label={`تحريك ${city.name} لأسفل`}
          disabled={busy || isLast}
          onClick={() => move('down')}
        >
          ↓
        </button>
        <button
          type="button"
          className="btn btn--outline"
          disabled={busy || !dirty}
          onClick={save}
        >
          {busy ? 'جارٍ…' : 'حفظ'}
        </button>
        <button type="button" className="btn btn--outline" disabled={busy} onClick={remove}>
          حذف
        </button>
      </div>

      {message && <span className="admin-success">{message}</span>}
      {error && (
        <span className="field__error" role="alert">
          {error}
        </span>
      )}
    </li>
  );
}
