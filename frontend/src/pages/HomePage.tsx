import { useEffect, useRef, useState } from 'react';
import ProductCard from '../components/ProductCard';
import OrderForm from '../components/OrderForm';
import { store } from '../config';
import { api, ApiError } from '../lib/api';
import type { Product } from '../types/product';
import type { ShippingRate } from '../types/order';
import './HomePage.css';

type CatalogState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; products: Product[]; rates: ShippingRate[]; threshold: number };

export default function HomePage() {
  const [catalog, setCatalog] = useState<CatalogState>({ status: 'loading' });
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const orderRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let cancelled = false;

    Promise.all([api.getProducts(), api.getShippingRates(), api.getFreeShippingThreshold()])
      .then(([products, rates, promotion]) => {
        if (cancelled) {
          return;
        }
        setCatalog({ status: 'ready', products, rates, threshold: promotion.minItems });
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        setCatalog({
          status: 'error',
          message:
            error instanceof ApiError
              ? error.message
              : 'تعذر تحميل المنتجات. يرجى المحاولة مرة أخرى.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    if (selectedProduct) {
      orderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [selectedProduct]);

  const products = catalog.status === 'ready' ? catalog.products : [];

  return (
    <div className="home">
      <section className="home-hero">
        <div className="container home-hero__inner">
          <h1 className="home-hero__title">{store.nameAr}</h1>
          <p className="home-hero__subtitle">{store.tagline}</p>
        </div>
      </section>

      <section className="container home-catalog" aria-labelledby="catalog-title">
        <h2 id="catalog-title" className="home-catalog__title">
          منتجاتنا
        </h2>

        {catalog.status === 'loading' && (
          <p className="home-catalog__state" role="status">
            جارٍ تحميل المنتجات…
          </p>
        )}

        {catalog.status === 'error' && (
          <div className="home-catalog__state home-catalog__state--error" role="alert">
            <p>{catalog.message}</p>
            <button
              type="button"
              className="btn btn--outline"
              onClick={() => {
                setCatalog({ status: 'loading' });
                setReloadKey((key) => key + 1);
              }}
            >
              إعادة المحاولة
            </button>
          </div>
        )}

        {catalog.status === 'ready' && products.length === 0 && (
          <p className="home-catalog__state">
            لا توجد منتجات متاحة حاليًا. يمكنك التواصل معنا على واتساب للاستفسار.
          </p>
        )}

        {catalog.status === 'ready' && products.length > 0 && (
          <div className="home-catalog__grid">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                selected={selectedProduct?.id === product.id}
                onSelect={setSelectedProduct}
              />
            ))}
          </div>
        )}

        {catalog.status === 'ready' && products.length > 1 && (
          <p className="home-catalog__hint">اسحب لليسار لعرض المزيد من المنتجات.</p>
        )}
      </section>

      {catalog.status === 'ready' && selectedProduct && (
        <section ref={orderRef} className="home-order" aria-labelledby="order-title">
          <div className="container">
            <h2 id="order-title" className="home-order__title">
              إتمام الطلب
            </h2>
            <OrderForm
              key={selectedProduct.id}
              product={selectedProduct}
              rates={catalog.rates}
              freeShippingMinItems={catalog.threshold}
            />
          </div>
        </section>
      )}
    </div>
  );
}
