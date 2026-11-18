import { useState } from 'react';
import { api, ApiError } from '../../lib/api';
import { useApiData } from '../../lib/useApiData';
import { formatPrice } from '../../lib/format';
import ProductEditor from './ProductEditor';
import type { AdminProduct } from '../../types/admin';
import type { ProductCategory } from '../../types/product';

const CATEGORY_LABELS: Record<ProductCategory, string> = {
  women: 'حريمي',
  men: 'رجالي',
};

export default function ProductsPanel() {
  const products = useApiData(api.listAllProducts);
  const [selection, setSelection] = useState<number | 'new' | null>(null);
  const [toggleError, setToggleError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const selected =
    typeof selection === 'number'
      ? (products.data?.find((product) => product.id === selection) ?? null)
      : null;

  function handleSaved(saved: AdminProduct) {
    products.reload();
    setSelection(saved.id);
  }

  async function toggleActive(product: AdminProduct) {
    setToggleError(null);
    try {
      await api.setProductActive(product.id, !product.isActive);
      products.reload();
    } catch (cause) {
      setToggleError(
        cause instanceof ApiError ? cause.message : 'تعذر تحديث حالة المنتج. حاول مرة أخرى.',
      );
    }
  }

  async function deleteProduct(product: AdminProduct) {
    setDeleteError(null);
    setDeletingId(product.id);

    try {
      await api.deleteProduct(product.id);
      setConfirmingId(null);
      products.reload();
    } catch (cause) {
      setConfirmingId(null);
      setDeleteError(
        cause instanceof ApiError ? cause.message : 'تعذر حذف المنتج. حاول مرة أخرى.',
      );
    } finally {
      setDeletingId(null);
    }
  }

  if (selection !== null) {
    if (typeof selection === 'number' && !selected) {
      return (
        <section className="admin-card">
          <p className="admin-muted" role="status">
            جارٍ تحميل المنتج…
          </p>
          <button type="button" className="btn btn--outline" onClick={() => setSelection(null)}>
            رجوع للمنتجات
          </button>
        </section>
      );
    }

    return (
      <ProductEditor
        key={String(selection)}
        product={selected}
        onSaved={handleSaved}
        onRefresh={products.reload}
        onClose={() => setSelection(null)}
      />
    );
  }

  return (
    <section className="admin-card" aria-labelledby="products-title">
      <div className="admin-card__head">
        <h2 id="products-title" className="admin-card__title">
          المنتجات
        </h2>
        <div className="admin-card__actions">
          <button type="button" className="btn btn--outline" onClick={products.reload}>
            تحديث
          </button>
          <button type="button" className="btn btn--primary" onClick={() => setSelection('new')}>
            إضافة منتج
          </button>
        </div>
      </div>

      {products.loading && (
        <p className="admin-muted" role="status">
          جارٍ تحميل المنتجات…
        </p>
      )}

      {products.error && (
        <p className="field__error" role="alert">
          {products.error}
        </p>
      )}

      {toggleError && (
        <p className="field__error" role="alert">
          {toggleError}
        </p>
      )}

      {deleteError && (
        <p className="field__error" role="alert">
          {deleteError}
        </p>
      )}

      {products.data && products.data.length === 0 && (
        <p className="admin-muted">
          لا توجد منتجات بعد. أضف أول منتج ليظهر للعملاء في صفحة المتجر.
        </p>
      )}

      {products.data && products.data.length > 0 && (
        <ul className="admin-list">
          {products.data.map((product) => (
            <li key={product.id} className="admin-list__item product-row">
              <div className="product-row__main">
                <p className="product-row__name">
                  {product.name}{' '}
                  {!product.isActive && <span className="status status--off">غير منشور</span>}
                </p>
                <p className="admin-muted">
                  {CATEGORY_LABELS[product.category]} · {formatPrice(product.price)} ·{' '}
                  {product.variants.length} لون · {product.images.length} صورة
                </p>
              </div>

              <div className="product-row__actions">
                <button
                  type="button"
                  className="btn btn--outline"
                  onClick={() => toggleActive(product)}
                >
                  {product.isActive ? 'إيقاف' : 'نشر'}
                </button>
                <button
                  type="button"
                  className="btn btn--outline"
                  onClick={() => setSelection(product.id)}
                >
                  تعديل
                </button>
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => {
                    setDeleteError(null);
                    setConfirmingId(product.id);
                  }}
                  disabled={deletingId === product.id}
                >
                  حذف
                </button>
              </div>

              {confirmingId === product.id && (
                <div className="row-confirm" role="group" aria-label="تأكيد حذف المنتج">
                  <p className="row-confirm__text">
                    حذف «{product.name}» نهائيًا مع ألوانه وصوره؟ الطلبات السابقة تحتفظ
                    ببياناتها ولا تتأثر.
                  </p>
                  <button
                    type="button"
                    className="btn btn--danger"
                    onClick={() => deleteProduct(product)}
                    disabled={deletingId === product.id}
                  >
                    {deletingId === product.id ? 'جارٍ الحذف…' : 'نعم، احذف'}
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={() => setConfirmingId(null)}
                    disabled={deletingId === product.id}
                  >
                    إلغاء
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
