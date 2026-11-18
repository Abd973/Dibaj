import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { api, ApiError } from '../../lib/api';
import { useApiData } from '../../lib/useApiData';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

interface PendingImage {
  file: File;
  previewUrl: string;
}

/**
 * Dashboard management for the home experience's «آراء العملاء» page.
 *
 * Upload and delete only, by agreement: the newest accepted screenshots appear
 * on `/reviews`, while the category pages keep their own fixed review strip.
 */
export default function ReviewsPanel() {
  const reviews = useApiData(api.getReviews);
  const [pending, setPending] = useState<PendingImage[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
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

  async function upload(event: FormEvent) {
    event.preventDefault();
    if (pending.length === 0) {
      setError('اختر صورة واحدة على الأقل من جهازك.');
      return;
    }

    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      for (const item of pending) {
        await api.uploadReview(item.file);
      }
      const uploaded = pending.length;
      clearPending();
      setMessage(uploaded === 1 ? 'تم رفع الصورة.' : `تم رفع ${uploaded} صور.`);
      reviews.reload();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'تعذر رفع الصور. يرجى المحاولة مرة أخرى.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number) {
    if (!window.confirm('حذف هذه الصورة من صفحة الآراء؟')) {
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await api.deleteReview(id);
      setMessage('تم حذف الصورة.');
      reviews.reload();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'تعذر حذف الصورة.');
    } finally {
      setBusy(false);
    }
  }

  const items = reviews.data ?? [];

  return (
    <section className="admin-card" aria-labelledby="reviews-panel-title">
      <div className="admin-card__head">
        <h2 id="reviews-panel-title" className="admin-card__title">
          آراء العملاء
        </h2>
      </div>

      <p className="admin-muted">
        هذه الصور تظهر في صفحة «آراء العملاء» التي يفتحها زر الصفحة الرئيسية. صفحات
        «حريمي» و«رجالي» لها صورها الحالية ولا تتغير من هنا.
      </p>

      {reviews.loading && (
        <p className="admin-muted" role="status">
          جارٍ تحميل الآراء…
        </p>
      )}

      {reviews.error && (
        <div className="admin-inline-row">
          <p className="field__error" role="alert">
            {reviews.error}
          </p>
          <button type="button" className="btn btn--outline" onClick={reviews.reload}>
            إعادة المحاولة
          </button>
        </div>
      )}

      {!reviews.loading && !reviews.error && items.length === 0 && (
        <p className="admin-muted">
          لا توجد صور مضافة من هنا بعد؛ تعرض الصفحة مؤقتًا الصور الثابتة الحالية.
        </p>
      )}

      {items.length > 0 && (
        <ul className="admin-list admin-list--compact">
          {items.map((review) => (
            <li key={review.id} className="admin-list__item image-row">
              <img className="image-row__thumb" src={review.url} alt={review.altText} />
              <span className="image-row__url" dir="ltr">
                {review.url}
              </span>
              <button
                type="button"
                className="btn btn--outline"
                onClick={() => remove(review.id)}
                disabled={busy}
              >
                حذف
              </button>
            </li>
          ))}
        </ul>
      )}

      <form className="admin-inline-form" onSubmit={upload} noValidate>
        <div className="field">
          <label className="field__label" htmlFor="review-images">
            إضافة صور
          </label>
          <input
            id="review-images"
            className="field__input"
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            onChange={(event) => handleSelection(event.target.files)}
          />
          <p className="admin-muted">يمكنك اختيار أكثر من صورة. الحد الأقصى 5 ميجابايت للصورة.</p>
        </div>

        <button type="submit" className="btn btn--primary" disabled={busy || pending.length === 0}>
          {busy ? 'جارٍ الرفع…' : `رفع ${pending.length || ''}`.trim()}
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

      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}

      {message && (
        <p className="admin-success" role="status">
          {message}
        </p>
      )}
    </section>
  );
}
