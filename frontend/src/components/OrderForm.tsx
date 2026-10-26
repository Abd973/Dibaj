import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import type { Product } from '../types/product';
import type { ShippingRate } from '../types/order';
import { formatPrice } from '../lib/format';
import { api, ApiError, resolveImageUrl } from '../lib/api';
import './OrderForm.css';

interface OrderFormProps {
  product: Product;
  rates: ShippingRate[];
  freeShippingMinItems: number;
}

interface OrderFormValues {
  variantId: string;
  quantity: string;
  name: string;
  phone: string;
  phoneAlt: string;
  governorate: string;
  city: string;
  address: string;
  notes: string;
}

type OrderFormErrors = Partial<Record<keyof OrderFormValues, string>>;

const PHONE_PATTERN = /^\d{11}$/;

/** Maps backend field-error names onto the form's own field names. */
const SERVER_FIELD_MAP: Record<string, keyof OrderFormValues> = {
  variantId: 'variantId',
  quantity: 'quantity',
  customerName: 'name',
  customerPhone: 'phone',
  customerPhoneAlt: 'phoneAlt',
  governorate: 'governorate',
  city: 'city',
  deliveryAddress: 'address',
  notes: 'notes',
};

function initialValues(product: Product): OrderFormValues {
  return {
    variantId: product.variants.length > 0 ? String(product.variants[0].id) : '',
    quantity: '1',
    name: '',
    phone: '',
    phoneAlt: '',
    governorate: '',
    city: '',
    address: '',
    notes: '',
  };
}

function validate(values: OrderFormValues, product: Product): OrderFormErrors {
  const errors: OrderFormErrors = {};

  if (values.name.trim().length < 3) {
    errors.name = 'يرجى إدخال الاسم بالكامل.';
  }
  if (!PHONE_PATTERN.test(values.phone.trim())) {
    errors.phone = 'رقم الهاتف يجب أن يكون 11 رقمًا بالأرقام الإنجليزية.';
  }
  if (values.phoneAlt.trim() && !PHONE_PATTERN.test(values.phoneAlt.trim())) {
    errors.phoneAlt = 'رقم الهاتف الإضافي يجب أن يكون 11 رقمًا.';
  }
  if (product.variants.length > 0 && !values.variantId) {
    errors.variantId = 'يرجى اختيار اللون.';
  }
  if (!values.governorate) {
    errors.governorate = 'يرجى اختيار المحافظة.';
  }
  if (!values.city.trim()) {
    errors.city = 'يرجى إدخال المدينة/المنطقة.';
  }
  if (values.address.trim().length < 5) {
    errors.address = 'يرجى إدخال العنوان بالتفصيل.';
  }

  const quantity = Number(values.quantity);
  if (!Number.isInteger(quantity) || quantity < 1) {
    errors.quantity = 'الكمية يجب أن تكون 1 على الأقل.';
  }

  return errors;
}

export default function OrderForm({ product, rates, freeShippingMinItems }: OrderFormProps) {
  const [values, setValues] = useState<OrderFormValues>(() => initialValues(product));
  const [errors, setErrors] = useState<OrderFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [orderReference, setOrderReference] = useState<string | null>(null);
  const formId = useId();

  const image = product.images[0];
  const quantity = Math.max(1, Number(values.quantity) || 1);
  const subtotal = product.price * quantity;

  const selectedRate = rates.find((rate) => rate.governorate === values.governorate);
  const freeShipping = freeShippingMinItems > 0 && quantity >= freeShippingMinItems;
  const shippingFee = selectedRate ? (freeShipping ? 0 : selectedRate.fee) : null;
  const total = subtotal + (shippingFee ?? 0);

  function update(key: keyof OrderFormValues, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function setQuantity(next: number) {
    update('quantity', String(Math.max(1, next)));
  }

  function resetForm() {
    setValues(initialValues(product));
    setErrors({});
    setSubmitError(null);
    setOrderReference(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) {
      return;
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
        variantId: product.variants.length > 0 ? Number(values.variantId) : null,
        quantity,
        customerName: values.name.trim(),
        customerPhone: values.phone.trim(),
        customerPhoneAlt: values.phoneAlt.trim() || null,
        governorate: values.governorate,
        city: values.city.trim(),
        deliveryAddress: values.address.trim(),
        notes: values.notes.trim() || null,
      });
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
          <p>
            رقم الطلب: <strong dir="ltr">{orderReference}</strong>
          </p>
          <p>سنتواصل معك في أقرب وقت لتأكيد الطلب وتفاصيل التوصيل.</p>
          <button type="button" className="btn btn--outline" onClick={resetForm}>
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
          className="order-form__thumb"
          src={image ? resolveImageUrl(image.url) : '/product-placeholder.svg'}
          alt={image?.alt ?? product.name}
        />
        <div>
          <h3 className="order-form__name">{product.name}</h3>
          <p className="order-form__price">{formatPrice(product.price)}</p>
        </div>
      </div>

      <form className="order-form__fields" onSubmit={handleSubmit} noValidate>
        {product.variants.length > 0 && (
          <div className="field">
            <span className="field__label">اللون</span>
            <div className="field__chips">
              {product.variants.map((variant) => (
                <button
                  key={variant.id}
                  type="button"
                  className={
                    'variant-chip' +
                    (values.variantId === String(variant.id) ? ' variant-chip--active' : '')
                  }
                  aria-pressed={values.variantId === String(variant.id)}
                  onClick={() => update('variantId', String(variant.id))}
                >
                  {variant.name}
                </button>
              ))}
            </div>
            {errors.variantId && (
              <p className="field__error" role="alert">
                {errors.variantId}
              </p>
            )}
          </div>
        )}

        <div className="field">
          <span className="field__label" id={`${formId}-quantity-label`}>
            الكمية
          </span>
          <div className="quantity-stepper" role="group" aria-labelledby={`${formId}-quantity-label`}>
            <button
              type="button"
              className="quantity-stepper__btn"
              aria-label="تقليل الكمية"
              onClick={() => setQuantity(quantity - 1)}
              disabled={quantity <= 1}
            >
              −
            </button>
            <input
              id={`${formId}-quantity`}
              className="field__input quantity-stepper__input"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              dir="ltr"
              value={values.quantity}
              aria-label="الكمية"
              aria-invalid={Boolean(errors.quantity)}
              onChange={(event) => update('quantity', event.target.value)}
            />
            <button
              type="button"
              className="quantity-stepper__btn"
              aria-label="زيادة الكمية"
              onClick={() => setQuantity(quantity + 1)}
            >
              +
            </button>
          </div>
          {errors.quantity && (
            <p className="field__error" role="alert">
              {errors.quantity}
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
              inputMode="numeric"
              autoComplete="tel"
              maxLength={11}
              dir="ltr"
              placeholder="01xxxxxxxxx"
              value={values.phone}
              aria-invalid={Boolean(errors.phone)}
              onChange={(event) => update('phone', event.target.value)}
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
              inputMode="numeric"
              autoComplete="tel"
              maxLength={11}
              dir="ltr"
              placeholder="01xxxxxxxxx"
              value={values.phoneAlt}
              aria-invalid={Boolean(errors.phoneAlt)}
              onChange={(event) => update('phoneAlt', event.target.value)}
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
            onChange={(event) => update('governorate', event.target.value)}
          >
            <option value="">اختر المحافظة</option>
            {rates.map((rate) => (
              <option key={rate.id} value={rate.governorate}>
                {rate.governorate} — {formatPrice(rate.fee)}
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
            المدينة / المنطقة
          </label>
          <input
            id={`${formId}-city`}
            className="field__input"
            type="text"
            autoComplete="address-level2"
            value={values.city}
            aria-invalid={Boolean(errors.city)}
            onChange={(event) => update('city', event.target.value)}
          />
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
          <div className="order-form__total-row">
            <span>سعر المنتج × {quantity}</span>
            <span>{formatPrice(subtotal)}</span>
          </div>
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
          <p className="order-form__shipping-note">
            تُحسب الأسعار والشحن مرة أخرى على الخادم قبل تأكيد الطلب.
          </p>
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
