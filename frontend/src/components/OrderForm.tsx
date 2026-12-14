import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { Product } from '../types/product';
import type { City, ShippingRate } from '../types/order';
import type { SaveLeadPayload } from '../types/lead';
import { formatPrice } from '../lib/format';
import { colourSwatch } from '../lib/colourSwatch';
import { normalizeEgyptianPhone } from '../lib/phone';
import { PRODUCT_PLACEHOLDER } from '../lib/productImage';
import PriceTag from './PriceTag';
import { api, ApiError, resolveImageUrl } from '../lib/api';
import { currentOrderSource } from '../lib/orderSource';
import './OrderForm.css';

interface OrderFormProps {
  product: Product;
  rates: ShippingRate[];
  freeShippingMinItems: number;
  /**
   * Called by the success screen's "order another product" button. In the
   * catalogue that closes the card; without it the form just starts over.
   */
  onStartOver?: () => void;
}

interface OrderFormValues {
  /**
   * Pieces per colour, keyed by variant id; 0 means "not ordering this colour".
   * A product without colours uses the single NO_VARIANT key instead.
   */
  quantities: Record<string, number>;
  name: string;
  phone: string;
  phoneAlt: string;
  governorate: string;
  city: string;
  /** Typed by the customer after choosing "غير ذلك" in the city select. */
  cityOther: string;
  address: string;
  notes: string;
}

/** `items` covers the colour list and quantities, which are one logical field. */
type OrderFormField =
  | 'items'
  | 'name'
  | 'phone'
  | 'phoneAlt'
  | 'governorate'
  | 'city'
  | 'address'
  | 'notes';

type OrderFormErrors = Partial<Record<OrderFormField, string>>;

/** Select value for "my city is not in the list": the customer then types it. */
const OTHER_CITY = '__other__';

/** Key used for the quantity of a product that has no colour variants. */
const NO_VARIANT = 'none';

/** One id per form session, so every lead save updates the same row. */
function newCheckoutId(): string {
  // `randomUUID` needs a secure context; production is HTTPS, but a LAN preview
  // over plain HTTP should still be able to open the store.
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

/** Maps backend field-error names onto the form's own field names. */
const SERVER_FIELD_MAP: Record<string, OrderFormField> = {
  items: 'items',
  customerName: 'name',
  customerPhone: 'phone',
  customerPhoneAlt: 'phoneAlt',
  governorate: 'governorate',
  city: 'city',
  deliveryAddress: 'address',
  notes: 'notes',
};

function initialValues(product: Product): OrderFormValues {
  // One piece of the first colour to start with; the rest sit at zero so the
  // customer only adds the colours they actually want.
  const quantities: Record<string, number> = {};
  product.variants.forEach((variant) => {
    quantities[String(variant.id)] = 0;
  });

  if (product.variants.length > 0) {
    quantities[String(product.variants[0].id)] = 1;
  } else {
    quantities[NO_VARIANT] = 1;
  }

  return {
    quantities,
    name: '',
    phone: '',
    phoneAlt: '',
    governorate: '',
    city: '',
    cityOther: '',
    address: '',
    notes: '',
  };
}

function validate(values: OrderFormValues, product: Product): OrderFormErrors {
  const errors: OrderFormErrors = {};

  if (values.name.trim().length < 3) {
    errors.name = 'يرجى إدخال الاسم بالكامل.';
  }
  if (!normalizeEgyptianPhone(values.phone)) {
    errors.phone = 'أدخل رقم هاتف مصري صحيح، مثل 01012345678 أو +201012345678.';
  }
  if (values.phoneAlt.trim() && !normalizeEgyptianPhone(values.phoneAlt)) {
    errors.phoneAlt = 'أدخل رقم هاتف مصري صحيح، مثل 01012345678 أو +201012345678.';
  }
  const pieces = piecesOrdered(values);
  if (pieces < 1) {
    errors.items =
      product.variants.length > 0
        ? 'يرجى اختيار لون واحد على الأقل.'
        : 'الكمية يجب أن تكون 1 على الأقل.';
  } else if (pieces > 9999) {
    errors.items = 'الكمية أكبر من المسموح.';
  }

  if (!values.governorate) {
    errors.governorate = 'يرجى اختيار المحافظة.';
  }
  if (!values.city) {
    errors.city = 'يرجى اختيار المدينة/المركز.';
  } else if (values.city === OTHER_CITY && values.cityOther.trim().length < 2) {
    errors.city = 'يرجى كتابة اسم المدينة أو المركز.';
  }
  if (values.address.trim().length < 5) {
    errors.address = 'يرجى إدخال العنوان بالتفصيل.';
  }

  return errors;
}

function piecesOrdered(values: OrderFormValues): number {
  return Object.values(values.quantities).reduce((sum, quantity) => sum + quantity, 0);
}

interface QuantityStepperProps {
  /** Colour name for the accessible labels; omitted for a product without colours. */
  name?: string;
  quantity: number;
  onChange: (next: number) => void;
}

/** 0..999 stepper. Zero is a valid state: it means "not this colour". */
function QuantityStepper({ name, quantity, onChange }: QuantityStepperProps) {
  const label = name ? `كمية ${name}` : 'الكمية';

  return (
    <div className="quantity-stepper" role="group" aria-label={label}>
      <button
        type="button"
        className="quantity-stepper__btn"
        aria-label={`تقليل ${label}`}
        onClick={() => onChange(quantity - 1)}
        disabled={quantity <= 0}
      >
        −
      </button>
      <input
        className="field__input quantity-stepper__input"
        type="number"
        inputMode="numeric"
        min="0"
        max="999"
        step="1"
        dir="ltr"
        value={quantity}
        aria-label={label}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <button
        type="button"
        className="quantity-stepper__btn"
        aria-label={`زيادة ${label}`}
        onClick={() => onChange(quantity + 1)}
        disabled={quantity >= 999}
      >
        +
      </button>
    </div>
  );
}

export default function OrderForm({
  product,
  rates,
  freeShippingMinItems,
  onStartOver,
}: OrderFormProps) {
  const [values, setValues] = useState<OrderFormValues>(() => initialValues(product));
  const [errors, setErrors] = useState<OrderFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [orderReference, setOrderReference] = useState<string | null>(null);
  const [cities, setCities] = useState<City[]>([]);
  const [citiesState, setCitiesState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const formId = useId();
  /** Shared by every save from this form, so the lead is updated, never duplicated. */
  const [checkoutId, setCheckoutId] = useState(newCheckoutId);
  /** Once the order is accepted, closing the page must not re-save it as a lead. */
  const submittedRef = useRef(false);
  const leadSaveTimer = useRef<number | null>(null);

  // Cities are fetched per governorate instead of shipping every list up front.
  // A failure is not fatal: the select still offers "غير ذلك" with free text.
  useEffect(() => {
    if (!values.governorate) {
      setCities([]);
      setCitiesState('idle');
      return;
    }

    let cancelled = false;
    setCitiesState('loading');
    api
      .getCities(values.governorate)
      .then((list) => {
        if (!cancelled) {
          setCities(list);
          setCitiesState('ready');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCities([]);
          setCitiesState('error');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [values.governorate]);

  const image = product.images[0];

  // Only colours with a quantity above zero become order lines.
  const lines = product.variants
    .map((variant) => ({
      key: String(variant.id),
      name: variant.name,
      /** `null` for a colour name the swatch table does not know. */
      swatch: colourSwatch(variant.name),
      quantity: values.quantities[String(variant.id)] ?? 0,
    }))
    .filter((line) => line.quantity > 0);

  const pieces =
    product.variants.length > 0
      ? lines.reduce((sum, line) => sum + line.quantity, 0)
      : (values.quantities[NO_VARIANT] ?? 0);

  const subtotal = product.price * pieces;

  const selectedRate = rates.find((rate) => rate.governorate === values.governorate);
  // The promotion counts every ordered piece, whatever the mix of colours.
  const freeShipping = freeShippingMinItems > 0 && pieces >= freeShippingMinItems;
  const shippingFee = selectedRate ? (freeShipping ? 0 : selectedRate.fee) : null;
  const total = subtotal + (shippingFee ?? 0);

  /**
   * What the seller would get if the customer closed the page now. A lead needs
   * a valid phone; the delivery fields are sent only as far as they are filled.
   */
  const leadPayload: SaveLeadPayload | null = (() => {
    const phone = normalizeEgyptianPhone(values.phone);
    if (!phone) {
      return null;
    }

    const chosenLines =
      product.variants.length > 0
        ? lines.map((line) => ({ variantId: Number(line.key), quantity: line.quantity }))
        : (values.quantities[NO_VARIANT] ?? 0) > 0
          ? [{ variantId: null, quantity: values.quantities[NO_VARIANT] ?? 0 }]
          : [];

    return {
      checkoutId,
      productId: product.id,
      items: chosenLines,
      customerName: values.name.trim(),
      customerPhone: phone,
      governorate: values.governorate,
      city: values.city === OTHER_CITY ? values.cityOther.trim() : values.city,
      deliveryAddress: values.address.trim(),
      source: currentOrderSource(),
    };
  })();

  // The page-close handlers run outside React's render, so they read the latest
  // payload from a ref instead of capturing stale form values.
  const leadRef = useRef(leadPayload);
  useEffect(() => {
    leadRef.current = leadPayload;
  }, [leadPayload]);

  /** Wait for the phone to settle instead of saving on every keystroke. */
  function scheduleLeadSave() {
    if (submittedRef.current) {
      return;
    }
    if (leadSaveTimer.current !== null) {
      window.clearTimeout(leadSaveTimer.current);
    }
    leadSaveTimer.current = window.setTimeout(() => {
      leadSaveTimer.current = null;
      if (leadRef.current) {
        // Best-effort: a failed lead save never interrupts the order form.
        void api.saveLead(leadRef.current).catch(() => {});
      }
    }, 1000);
  }

  /** Save immediately, skipping the debounce; used when the form goes away. */
  function flushLead() {
    if (submittedRef.current) {
      return;
    }
    if (leadSaveTimer.current !== null) {
      window.clearTimeout(leadSaveTimer.current);
      leadSaveTimer.current = null;
    }
    if (leadRef.current) {
      // `keepalive` lets the request finish while the page goes away.
      void api.saveLead(leadRef.current, true).catch(() => {});
    }
  }

  // Closing the tab or leaving the form is the last chance to keep the lead.
  useEffect(() => {
    function onVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        flushLead();
      }
    }

    window.addEventListener('pagehide', flushLead);
    // Phones sometimes only report a switch away from the tab.
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', flushLead);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      // In-app navigation unmounts the form without unloading the page.
      flushLead();
    };
  }, []);

  function update(key: Exclude<OrderFormField, 'items'>, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  /** Clamped to 0..999; zero simply drops the colour from the order. */
  function setQuantity(variantKey: string, next: number) {
    const clamped = Math.min(999, Math.max(0, Math.floor(next)));
    setValues((prev) => ({
      ...prev,
      quantities: { ...prev.quantities, [variantKey]: Number.isFinite(clamped) ? clamped : 0 },
    }));
    setErrors((prev) => ({ ...prev, items: undefined }));
  }

  /** Changing the governorate invalidates the chosen city. */
  function changeGovernorate(governorate: string) {
    setValues((prev) => ({ ...prev, governorate, city: '', cityOther: '' }));
    setErrors((prev) => ({ ...prev, governorate: undefined, city: undefined }));
  }

  function changeCity(city: string) {
    setValues((prev) => ({ ...prev, city, cityOther: city === OTHER_CITY ? prev.cityOther : '' }));
    setErrors((prev) => ({ ...prev, city: undefined }));
  }

  function changeCityOther(cityOther: string) {
    setValues((prev) => ({ ...prev, cityOther }));
    setErrors((prev) => ({ ...prev, city: undefined }));
  }

  function resetForm() {
    setValues(initialValues(product));
    setErrors({});
    setSubmitError(null);
    setOrderReference(null);
    submittedRef.current = false;
    // A fresh form is a fresh lead; the old one already belongs to a real order.
    setCheckoutId(newCheckoutId());
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) {
      return;
    }

    // The order itself converts this form's lead on the server. A pending save
    // must not race it, or a stale open lead could appear after checkout.
    if (leadSaveTimer.current !== null) {
      window.clearTimeout(leadSaveTimer.current);
      leadSaveTimer.current = null;
    }

    const nextErrors = validate(values, product);
    setErrors(nextErrors);
    setSubmitError(null);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const confirmation = await api.placeOrder({
        productId: product.id,
        items:
          product.variants.length > 0
            ? lines.map((line) => ({ variantId: Number(line.key), quantity: line.quantity }))
            : [{ variantId: null, quantity: values.quantities[NO_VARIANT] ?? 0 }],
        customerName: values.name.trim(),
        customerPhone: normalizeEgyptianPhone(values.phone) ?? values.phone.trim(),
        customerPhoneAlt: values.phoneAlt.trim()
          ? (normalizeEgyptianPhone(values.phoneAlt) ?? values.phoneAlt.trim())
          : null,
        governorate: values.governorate,
        city: values.city === OTHER_CITY ? values.cityOther.trim() : values.city,
        deliveryAddress: values.address.trim(),
        notes: values.notes.trim() || null,
        source: currentOrderSource(),
        checkoutId,
      });
      submittedRef.current = true;
      setOrderReference(confirmation.orderReference);
    } catch (error) {
      if (error instanceof ApiError) {
        const serverErrors: OrderFormErrors = {};
        for (const [field, message] of Object.entries(error.fields)) {
          const formField = SERVER_FIELD_MAP[field];
          if (formField) {
            serverErrors[formField] = message;
          }
        }
        setErrors(serverErrors);
        setSubmitError(error.message);
      } else {
        setSubmitError('تعذر إرسال الطلب. يرجى المحاولة مرة أخرى.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (orderReference) {
    return (
      <div className="order-form">
        <div className="order-form__success" role="status">
          <h3 className="order-form__success-title">تم استلام طلبك</h3>

          <p>سنتواصل معك في أقرب وقت لتأكيد الطلب وتفاصيل التوصيل.</p>
          <button
            type="button"
            className="btn btn--outline"
            onClick={() => (onStartOver ? onStartOver() : resetForm())}
          >
            طلب منتج آخر
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="order-form">
      <div className="order-form__summary">
        <img
          className={image ? 'order-form__thumb' : 'order-form__thumb is-placeholder'}
          src={image ? resolveImageUrl(image.url) : PRODUCT_PLACEHOLDER}
          alt={image?.alt ?? product.name}
        />
        <div>
          <h3 className="order-form__name">{product.name}</h3>
          <p className="order-form__price">
            <PriceTag price={product.price} compareAtPrice={product.compareAtPrice} />
          </p>
        </div>
      </div>

      <form className="order-form__fields" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <span className="field__label">
            {product.variants.length > 0 ? 'الألوان والكميات' : 'الكمية'}
          </span>

          {product.variants.length > 0 ? (
            <div className="colour-list">
              {product.variants.map((variant) => {
                const key = String(variant.id);
                const swatch = colourSwatch(variant.name);
                return (
                  <div className="colour-row" key={variant.id}>
                    <span className="colour-row__label">
                      {/* Purely visual: the colour name beside it says the same thing. */}
                      {swatch && (
                        <span
                          className="colour-row__swatch"
                          style={{ backgroundColor: swatch }}
                          aria-hidden="true"
                        />
                      )}
                      <span className="colour-row__name">{variant.name}</span>
                    </span>
                    <QuantityStepper
                      name={variant.name}
                      quantity={values.quantities[key] ?? 0}
                      onChange={(next) => setQuantity(key, next)}
                    />
                  </div>
                );
              })}
            </div>
          ) : (
            <QuantityStepper
              quantity={values.quantities[NO_VARIANT] ?? 0}
              onChange={(next) => setQuantity(NO_VARIANT, next)}
            />
          )}

          {product.variants.length > 0 && (
            <p className="field__hint">
              حدد الكمية لكل لون تريده — يمكنك طلب أكثر من لون في نفس الطلب.
            </p>
          )}
          {errors.items && (
            <p className="field__error" role="alert">
              {errors.items}
            </p>
          )}
        </div>

        <div className="field">
          <label className="field__label" htmlFor={`${formId}-name`}>
            الاسم بالكامل
          </label>
          <input
            id={`${formId}-name`}
            className="field__input"
            type="text"
            autoComplete="name"
            value={values.name}
            aria-invalid={Boolean(errors.name)}
            onChange={(event) => update('name', event.target.value)}
          />
          {errors.name && (
            <p className="field__error" role="alert">
              {errors.name}
            </p>
          )}
        </div>

        <div className="order-form__row">
          <div className="field">
            <label className="field__label" htmlFor={`${formId}-phone`}>
              رقم الهاتف
            </label>
            <input
              id={`${formId}-phone`}
              className="field__input"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={20}
              dir="ltr"
              value={values.phone}
              aria-invalid={Boolean(errors.phone)}
              onChange={(event) => update('phone', event.target.value)}
              onBlur={() => {
                const normalized = normalizeEgyptianPhone(values.phone);
                if (normalized && normalized !== values.phone) {
                  update('phone', normalized);
                }
                if (normalized) {
                  scheduleLeadSave();
                }
              }}
            />
            {errors.phone && (
              <p className="field__error" role="alert">
                {errors.phone}
              </p>
            )}
          </div>

          <div className="field">
            <label className="field__label" htmlFor={`${formId}-phone-alt`}>
              رقم هاتف إضافي (اختياري)
            </label>
            <input
              id={`${formId}-phone-alt`}
              className="field__input"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={20}
              dir="ltr"
              value={values.phoneAlt}
              aria-invalid={Boolean(errors.phoneAlt)}
              onChange={(event) => update('phoneAlt', event.target.value)}
              onBlur={() => {
                const normalized = normalizeEgyptianPhone(values.phoneAlt);
                if (normalized && normalized !== values.phoneAlt) {
                  update('phoneAlt', normalized);
                }
              }}
            />
            {errors.phoneAlt && (
              <p className="field__error" role="alert">
                {errors.phoneAlt}
              </p>
            )}
          </div>
        </div>

        <div className="field">
          <label className="field__label" htmlFor={`${formId}-governorate`}>
            المحافظة
          </label>
          <select
            id={`${formId}-governorate`}
            className="field__input"
            value={values.governorate}
            aria-invalid={Boolean(errors.governorate)}
            onChange={(event) => changeGovernorate(event.target.value)}
          >
            <option value="">اختر المحافظة</option>
            {/*
              Names only: the fee for the chosen governorate is shown once, in
              the totals block under the form, not next to every option.
            */}
            {rates.map((rate) => (
              <option key={rate.id} value={rate.governorate}>
                {rate.governorate}
              </option>
            ))}
          </select>
          {errors.governorate && (
            <p className="field__error" role="alert">
              {errors.governorate}
            </p>
          )}
        </div>

        <div className="field">
          <label className="field__label" htmlFor={`${formId}-city`}>
            المدينة / المركز
          </label>
          <select
            id={`${formId}-city`}
            className="field__input"
            value={values.city}
            disabled={!values.governorate || citiesState === 'loading'}
            aria-invalid={Boolean(errors.city)}
            onChange={(event) => changeCity(event.target.value)}
          >
            <option value="">
              {!values.governorate
                ? 'اختر المحافظة أولًا'
                : citiesState === 'loading'
                  ? 'جارٍ تحميل المدن…'
                  : 'اختر المدينة / المركز'}
            </option>
            {cities.map((city) => (
              <option key={city.id} value={city.name}>
                {city.name}
              </option>
            ))}
            {/* {values.governorate && citiesState !== 'loading' && (
              <option value={OTHER_CITY}>غير ذلك — اكتب اسم المدينة</option>
            )} */}
            
          </select>
          {citiesState === 'error' && (
            <p className="field__hint">
              تعذر تحميل قائمة المدن. اختر «غير ذلك» واكتب اسم مدينتك، أو أعد تحميل الصفحة.
            </p>
          )}
          {citiesState === 'ready' && cities.length === 0 && (
            <p className="field__hint">
              لا توجد مدن مسجلة لهذه المحافظة بعد — اختر «غير ذلك» واكتب اسم مدينتك.
            </p>
          )}
          {values.city === OTHER_CITY && (
            <input
              id={`${formId}-city-other`}
              className="field__input"
              type="text"
              autoComplete="address-level2"
              placeholder="اسم المدينة أو المركز"
              aria-label="اسم المدينة أو المركز"
              value={values.cityOther}
              aria-invalid={Boolean(errors.city)}
              onChange={(event) => changeCityOther(event.target.value)}
            />
          )}
          {errors.city && (
            <p className="field__error" role="alert">
              {errors.city}
            </p>
          )}
        </div>

        <div className="field">
          <label className="field__label" htmlFor={`${formId}-address`}>
            العنوان بالتفصيل
          </label>
          <textarea
            id={`${formId}-address`}
            className="field__input"
            rows={3}
            autoComplete="street-address"
            value={values.address}
            aria-invalid={Boolean(errors.address)}
            onChange={(event) => update('address', event.target.value)}
          />
          {errors.address && (
            <p className="field__error" role="alert">
              {errors.address}
            </p>
          )}
        </div>

        <div className="field">
          <label className="field__label" htmlFor={`${formId}-notes`}>
            ملاحظات (اختياري)
          </label>
          <textarea
            id={`${formId}-notes`}
            className="field__input"
            rows={2}
            value={values.notes}
            onChange={(event) => update('notes', event.target.value)}
          />
        </div>

        <div className="order-form__totals">
          {product.variants.length > 0 ? (
            lines.length > 0 ? (
              lines.map((line) => (
                <div className="order-form__total-row order-form__total-row--line" key={line.key}>
                  <span className="colour-line__label">
                    {line.swatch && (
                      <span
                        className="colour-row__swatch"
                        style={{ backgroundColor: line.swatch }}
                        aria-hidden="true"
                      />
                    )}
                    {line.name} × {line.quantity}
                  </span>
                  <span>{formatPrice(product.price * line.quantity)}</span>
                </div>
              ))
            ) : (
              <p className="order-form__shipping-note">لم تختر أي لون بعد.</p>
            )
          ) : (
            <div className="order-form__total-row">
              <span>سعر المنتج × {pieces}</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
          )}

          {product.variants.length > 0 && (
            <div className="order-form__total-row">
              <span>إجمالي المنتجات ({pieces} قطعة)</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
          )}

          <div className="order-form__total-row">
            <span>الشحن</span>
            <span>
              {selectedRate
                ? freeShipping
                  ? 'مجاني'
                  : formatPrice(selectedRate.fee)
                : 'يُحدد حسب المحافظة'}
            </span>
          </div>
          <div className="order-form__total-row order-form__total-row--grand">
            <span>الإجمالي</span>
            <span>{selectedRate ? formatPrice(total) : formatPrice(subtotal)}</span>
          </div>
          {freeShipping && (
            <p className="order-form__shipping-note">
              شحن مجاني عند طلب {freeShippingMinItems} قطع أو أكثر.
            </p>
          )}
        </div>

        {submitError && (
          <p className="field__error" role="alert">
            {submitError}
          </p>
        )}

        <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
          {submitting ? 'جارٍ إرسال الطلب…' : 'إرسال الطلب'}
        </button>
      </form>
    </div>
  );
}
