import { useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { api, ApiError, resolveImageUrl } from '../../lib/api';
import type {
  AdminProduct,
  AdminProductImage,
  AdminProductVariant,
  ProductWritePayload,
} from '../../types/admin';
import type { ProductCategory } from '../../types/product';

interface ProductEditorProps {
  /** `null` creates a new product. */
  product: AdminProduct | null;
  onSaved: (product: AdminProduct) => void;
  onRefresh: () => void;
  onClose: () => void;
}

export default function ProductEditor({
  product,
  onSaved,
  onRefresh,
  onClose,
}: ProductEditorProps) {
  const [name, setName] = useState(product?.name ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [category, setCategory] = useState<ProductCategory | ''>(product?.category ?? '');
  const [price, setPrice] = useState(product ? String(product.price) : '');
  const [compareAtPrice, setCompareAtPrice] = useState(
    product ? String(product.compareAtPrice ?? '') : '',
  );
  const [isActive, setIsActive] = useState(product?.isActive ?? true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const formId = useId();

  async function saveProduct(event: FormEvent) {
    event.preventDefault();
    if (saving) {
      return;
    }

    const priceValue = Number(price);
    if (!name.trim()) {
      setFieldErrors({ name: 'اسم المنتج مطلوب.' });
      return;
    }
    if (!category) {
      setFieldErrors({ category: 'اختر القسم الذي يظهر فيه المنتج.' });
      return;
    }
    if (!Number.isFinite(priceValue) || priceValue < 0) {
      setFieldErrors({ price: 'أدخل سعرًا صحيحًا (0 أو أكثر).' });
      return;
    }

    // Empty means "no offer"; otherwise it must beat the charged price, which is
    // the same rule the database and the Edge Function enforce.
    const compareAtValue = compareAtPrice.trim() === '' ? null : Number(compareAtPrice);
    if (compareAtValue !== null && (!Number.isFinite(compareAtValue) || compareAtValue < 0)) {
      setFieldErrors({ compareAtPrice: 'أدخل سعرًا صحيحًا (0 أو أكثر) أو اتركه فارغًا.' });
      return;
    }
    if (compareAtValue !== null && compareAtValue <= priceValue) {
      setFieldErrors({ compareAtPrice: 'السعر قبل الخصم يجب أن يكون أعلى من السعر الحالي.' });
      return;
    }
    setFieldErrors({});

    const payload: ProductWritePayload = {
      name: name.trim(),
      description: description.trim(),
      price: priceValue,
      compareAtPrice: compareAtValue,
      category,
      isActive,
    };

    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const saved = product
        ? await api.updateProduct(product.id, payload)
        : await api.createProduct(payload);
      setMessage(product ? 'تم حفظ المنتج.' : 'تم إنشاء المنتج.');
      onSaved(saved);
    } catch (cause) {
      if (cause instanceof ApiError) {
        setFieldErrors(cause.fields);
        setError(cause.message);
      } else {
        setError('تعذر حفظ المنتج. يرجى المحاولة مرة أخرى.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="admin-card" aria-labelledby="product-editor-title">
      <div className="admin-card__head">
        <h2 id="product-editor-title" className="admin-card__title">
          {product ? 'تعديل منتج' : 'منتج جديد'}
        </h2>
        <button type="button" className="btn btn--outline" onClick={onClose}>
          رجوع للمنتجات
        </button>
      </div>

      <form className="admin-form" onSubmit={saveProduct} noValidate>
        <div className="field">
          <label className="field__label" htmlFor={`${formId}-name`}>
            اسم المنتج
          </label>
          <input
            id={`${formId}-name`}
            className="field__input"
            type="text"
            value={name}
            aria-invalid={Boolean(fieldErrors.name)}
            onChange={(event) => setName(event.target.value)}
          />
          {fieldErrors.name && (
            <p className="field__error" role="alert">
              {fieldErrors.name}
            </p>
          )}
        </div>

        <div className="field">
          <label className="field__label" htmlFor={`${formId}-category`}>
            القسم
          </label>
          <select
            id={`${formId}-category`}
            className="field__input"
            value={category}
            aria-invalid={Boolean(fieldErrors.category)}
            onChange={(event) => setCategory(event.target.value as ProductCategory | '')}
          >
            <option value="">اختر القسم</option>
            <option value="women">حريمي</option>
            <option value="men">رجالي</option>
          </select>
          <p className="admin-muted">يظهر المنتج في صفحة القسم المختار فقط.</p>
          {fieldErrors.category && (
            <p className="field__error" role="alert">
              {fieldErrors.category}
            </p>
          )}
        </div>

        <div className="field">
          <label className="field__label" htmlFor={`${formId}-description`}>
            الوصف
          </label>
          <textarea
            id={`${formId}-description`}
            className="field__input"
            rows={3}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>

        <div className="admin-form__row">
          <div className="field">
            <label className="field__label" htmlFor={`${formId}-price`}>
              السعر (ج.م)
            </label>
            <input
              id={`${formId}-price`}
              className="field__input"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              dir="ltr"
              value={price}
              aria-invalid={Boolean(fieldErrors.price)}
              onChange={(event) => setPrice(event.target.value)}
            />
            {fieldErrors.price && (
              <p className="field__error" role="alert">
                {fieldErrors.price}
              </p>
            )}
          </div>

          <label className="admin-checkbox">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
            />
            منشور للعملاء
          </label>
        </div>

        <div className="field">
          <label className="field__label" htmlFor={`${formId}-compare-price`}>
            السعر قبل الخصم (اختياري)
          </label>
          <input
            id={`${formId}-compare-price`}
            className="field__input"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            dir="ltr"
            value={compareAtPrice}
            aria-invalid={Boolean(fieldErrors.compareAtPrice)}
            onChange={(event) => setCompareAtPrice(event.target.value)}
          />
          <p className="admin-muted">
            يظهر مشطوبًا بعد كلمة «بدل» بجانب السعر الحالي، مثل: 750 بدل 850. اتركه فارغًا
            لعرض سعر واحد.
          </p>
          {fieldErrors.compareAtPrice && (
            <p className="field__error" role="alert">
              {fieldErrors.compareAtPrice}
            </p>
          )}
        </div>

        {error && (
          <p className="field__error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn btn--primary" disabled={saving}>
          {saving ? 'جارٍ الحفظ…' : 'حفظ المنتج'}
        </button>

        {message && (
          <p className="admin-success" role="status">
            {message}
          </p>
        )}
      </form>

      {product ? (
        <>
          <VariantSection product={product} onChanged={onRefresh} />
          <ImageSection product={product} onChanged={onRefresh} />
        </>
      ) : (
        <p className="admin-muted">
          احفظ المنتج أولًا ثم أضف الألوان والصور.
        </p>
      )}
    </section>
  );
}

// --- Variants ---

function VariantSection({ product, onChanged }: { product: AdminProduct; onChanged: () => void }) {
  const [name, setName] = useState('');
  const [sortOrder, setSortOrder] = useState('0');
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function addVariant(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      setError('اسم اللون مطلوب.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api.addVariant(product.id, {
        name: name.trim(),
        isActive,
        sortOrder: Number(sortOrder) || 0,
      });
      setName('');
      setSortOrder('0');
      onChanged();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'تعذر إضافة اللون.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="admin-subsection">
      <h3 className="admin-subsection__title">الألوان / الخيارات</h3>

      {product.variants.length === 0 && <p className="admin-muted">لا توجد ألوان بعد.</p>}

      <ul className="admin-list admin-list--compact">
        {product.variants.map((variant) => (
          <VariantRow
            key={variant.id}
            productId={product.id}
            variant={variant}
            onChanged={onChanged}
          />
        ))}
      </ul>

      <form className="admin-inline-form" onSubmit={addVariant} noValidate>
        <div className="field">
          <label className="field__label" htmlFor="new-variant-name">
            إضافة لون
          </label>
          <input
            id="new-variant-name"
            className="field__input"
            type="text"
            placeholder="مثال: أحمر"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="new-variant-sort">
            الترتيب
          </label>
          <input
            id="new-variant-sort"
            className="field__input field__input--short"
            type="number"
            dir="ltr"
            min="0"
            value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value)}
          />
        </div>
        <label className="admin-checkbox">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(event) => setIsActive(event.target.checked)}
          />
          متاح
        </label>
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? 'جارٍ الإضافة…' : 'إضافة'}
        </button>
      </form>

      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

function VariantRow({
  productId,
  variant,
  onChanged,
}: {
  productId: number;
  variant: AdminProductVariant;
  onChanged: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(variant.name);
  const [sortOrder, setSortOrder] = useState(String(variant.sortOrder));
  const [isActive, setIsActive] = useState(variant.isActive);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function startEditing() {
    setName(variant.name);
    setSortOrder(String(variant.sortOrder));
    setIsActive(variant.isActive);
    setError(null);
    setEditing(true);
  }

  async function save() {
    if (!name.trim()) {
      setError('اسم اللون مطلوب.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api.updateVariant(productId, variant.id, {
        name: name.trim(),
        isActive,
        sortOrder: Number(sortOrder) || 0,
      });
      setEditing(false);
      onChanged();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'تعذر حفظ اللون.');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(`حذف اللون "${variant.name}"؟`)) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api.deleteVariant(productId, variant.id);
      onChanged();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'تعذر حذف اللون.');
    } finally {
      setBusy(false);
    }
  }

  if (editing) {
    return (
      <li className="admin-list__item admin-list__item--column">
        <div className="admin-inline-form">
          <div className="field">
            <label className="field__label">اسم اللون</label>
            <input
              className="field__input"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div className="field">
            <label className="field__label">الترتيب</label>
            <input
              className="field__input field__input--short"
              type="number"
              dir="ltr"
              min="0"
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value)}
            />
          </div>
          <label className="admin-checkbox">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
            />
            متاح
          </label>
          <button type="button" className="btn btn--primary" onClick={save} disabled={busy}>
            حفظ
          </button>
          <button
            type="button"
            className="btn btn--outline"
            onClick={() => setEditing(false)}
            disabled={busy}
          >
            إلغاء
          </button>
        </div>
        {error && (
          <p className="field__error" role="alert">
            {error}
          </p>
        )}
      </li>
    );
  }

  return (
    <li className="admin-list__item admin-list__item--column">
      <div className="admin-inline-row">
        <span>
          {variant.name}{' '}
          {!variant.isActive && <span className="status status--off">غير متاح</span>}
        </span>
        <span className="admin-inline-row__actions">
          <button type="button" className="btn btn--outline" onClick={startEditing}>
            تعديل
          </button>
          <button type="button" className="btn btn--outline" onClick={remove} disabled={busy}>
            حذف
          </button>
        </span>
      </div>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </li>
  );
}

// --- Images ---

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

interface PendingImage {
  file: File;
  previewUrl: string;
}

function ImageSection({ product, onChanged }: { product: AdminProduct; onChanged: () => void }) {
  const [pending, setPending] = useState<PendingImage[]>([]);
  const [altText, setAltText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  function clearPending() {
    for (const item of pending) {
      URL.revokeObjectURL(item.previewUrl);
    }
    setPending([]);
    if (fileInput.current) {
      fileInput.current.value = '';
    }
  }

  function handleSelection(selection: FileList | null) {
    const files = Array.from(selection ?? []);
    setError(null);
    setMessage(null);

    for (const file of files) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        setError('الصيغ المسموحة: JPG أو PNG أو WebP أو GIF.');
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setError('حجم الصورة يجب ألا يتجاوز 5 ميجابايت.');
        return;
      }
    }

    clearPending();
    setPending(files.map((file) => ({ file, previewUrl: URL.createObjectURL(file) })));
  }

  async function uploadImages(event: FormEvent) {
    event.preventDefault();
    if (pending.length === 0) {
      setError('اختر صورة واحدة على الأقل من جهازك.');
      return;
    }

    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      let sortOrder = product.images.length;
      for (const item of pending) {
        await api.uploadImage(product.id, item.file, altText.trim() || null, sortOrder);
        sortOrder += 1;
      }
      const uploaded = pending.length;
      clearPending();
      setAltText('');
      setMessage(uploaded === 1 ? 'تم رفع الصورة.' : `تم رفع ${uploaded} صور.`);
      onChanged();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'تعذر رفع الصورة. يرجى المحاولة مرة أخرى.');
    } finally {
      setBusy(false);
    }
  }

  async function removeImage(image: AdminProductImage) {
    if (!window.confirm('حذف هذه الصورة؟')) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api.deleteImage(product.id, image.id);
      onChanged();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'تعذر حذف الصورة.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="admin-subsection">
      <h3 className="admin-subsection__title">الصور</h3>

      {product.images.length === 0 && <p className="admin-muted">لا توجد صور بعد.</p>}

      <ul className="admin-list admin-list--compact">
        {product.images.map((image) => (
          <li key={image.id} className="admin-list__item image-row">
            <img
              className="image-row__thumb"
              src={resolveImageUrl(image.url)}
              alt={image.altText ?? ''}
            />
            <span className="image-row__url" dir="ltr">
              {image.url}
            </span>
            <button
              type="button"
              className="btn btn--outline"
              onClick={() => removeImage(image)}
              disabled={busy}
            >
              حذف
            </button>
          </li>
        ))}
      </ul>

      <form className="admin-inline-form" onSubmit={uploadImages} noValidate>
        <div className="field">
          <label className="field__label" htmlFor="new-image-file">
            صور من جهازك
          </label>
          <input
            id="new-image-file"
            ref={fileInput}
            className="field__input"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            onChange={(event) => handleSelection(event.target.files)}
          />
          <p className="admin-muted">JPG أو PNG أو WebP أو GIF، وحتى 5 ميجابايت للصورة.</p>
        </div>
        <div className="field">
          <label className="field__label" htmlFor="new-image-alt">
            وصف الصور (اختياري)
          </label>
          <input
            id="new-image-alt"
            className="field__input"
            type="text"
            value={altText}
            onChange={(event) => setAltText(event.target.value)}
          />
        </div>
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? 'جارٍ الرفع…' : 'رفع الصور'}
        </button>
      </form>

      {pending.length > 0 && (
        <ul className="admin-list admin-list--compact">
          {pending.map((item) => (
            <li key={item.previewUrl} className="admin-list__item image-row">
              <img className="image-row__thumb" src={item.previewUrl} alt="" />
              <span className="image-row__url">{item.file.name}</span>
              <span className="admin-muted">{Math.round(item.file.size / 1024)} ك.ب</span>
            </li>
          ))}
        </ul>
      )}

      {message && (
        <p className="admin-success" role="status">
          {message}
        </p>
      )}

      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
