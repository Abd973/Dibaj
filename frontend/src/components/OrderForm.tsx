import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import type { Product } from '../types/product';
import { formatPrice } from '../lib/format';
import { governorates } from '../data/governorates';
import './OrderForm.css';

interface OrderFormProps {
  product: Product;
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

function initialValues(product: Product): OrderFormValues {
  return {
    variantId: product.variants?.[0]?.id ?? '',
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
  if (!PHONE_PATTERN.test(values.phone)) {
    errors.phone = 'رقم الهاتف يجب أن يكون 11 رقمًا بالأرقام الإنجليزية.';
  }
  if (values.phoneAlt.trim() && !PHONE_PATTERN.test(values.phoneAlt)) {
    errors.phoneAlt = 'رقم الهاتف الإضافي يجب أن يكون 11 رقمًا.';
  }
  if (product.variants?.length && !values.variantId) {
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

export default function OrderForm({ product }: OrderFormProps) {
  const [values, setValues] = useState<OrderFormValues>(() => initialValues(product));
  const [errors, setErrors] = useState<OrderFormErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const formId = useId();

  const image = product.images[0];
  const quantity = Math.max(1, Number(values.quantity) || 1);
  const subtotal = product.price * quantity;

  function update(key: keyof OrderFormValues, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setSubmitted(false);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors = validate(values, product);
    setErrors(nextErrors);
    setSubmitted(Object.keys(nextErrors).length === 0);
  }

  return (
    <div className="order-form">
      <div className="order-form__summary">
        <img
          className="order-form__thumb"
          src={image?.url ?? '/product-placeholder.svg'}
          alt={image?.alt ?? product.name}
        />
        <div>
          <h3 className="order-form__name">{product.name}</h3>
          <p className="order-form__price">{formatPrice(product.price)}</p>
        </div>
      </div>

      <form className="order-form__fields" onSubmit={handleSubmit} noValidate>
        {product.variants && product.variants.length > 0 && (
          <div className="field">
            <span className="field__label">اللون</span>
            <div className="field__chips">
              {product.variants.map((variant) => (
                <button
                  key={variant.id}
                  type="button"
                  className={
                    'variant-chip' +
                    (values.variantId === variant.id ? ' variant-chip--active' : '')
                  }
                  aria-pressed={values.variantId === variant.id}
                  onClick={() => update('variantId', variant.id)}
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
          <label className="field__label" htmlFor={`${formId}-quantity`}>
            الكمية
          </label>
          <input
            id={`${formId}-quantity`}
            className="field__input field__input--short"
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            dir="ltr"
            value={values.quantity}
            aria-invalid={Boolean(errors.quantity)}
            onChange={(event) => update('quantity', event.target.value)}
          />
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
            {governorates.map((governorate) => (
              <option key={governorate} value={governorate}>
                {governorate}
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
          <p className="order-form__shipping-note">
            تُضاف تكلفة الشحن حسب المحافظة عند تأكيد الطلب.
          </p>
        </div>

        <button type="submit" className="btn btn--primary btn--block">
          إرسال الطلب
        </button>

        {submitted && (
          <p className="order-form__notice" role="status">
            تم التحقق من البيانات. سيتم ربط الطلب بقاعدة البيانات وحفظه في الخطوة
            التالية.
          </p>
        )}
      </form>
    </div>
  );
}
