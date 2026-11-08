import { useState } from 'react';
import type { Product } from '../types/product';
import OrderForm from '../components/OrderForm';
import ProductOffer from '../components/ProductOffer';
import VariantsShowcase from '../components/VariantsShowcase';
import InspectionSection from '../components/InspectionSection';
import ReviewsSection from '../components/ReviewsSection';
import { customerReviews, whatsappLink } from '../config';
import { api } from '../lib/api';
import { useApiData } from '../lib/useApiData';
import './HomePage.css';

/**
 * The storefront: the products, then real customer feedback at the end. Each
 * card opens its own order form underneath it, so the customer picks a scarf
 * and fills the form without leaving the page.
 */
export default function HomePage() {
  const catalog = useApiData(api.getProducts);
  // Shipping is per governorate, not per product, so both lists are fetched once
  // for the page and handed to whichever form the customer opens.
  const ratesState = useApiData(api.getShippingRates);
  const promotionState = useApiData(api.getFreeShippingThreshold);

  const products = catalog.data ?? [];
  const [openProductId, setOpenProductId] = useState<number | null>(null);

  /** One open form at a time; the same button closes it. */
  function toggleProduct(productId: number) {
    setOpenProductId((current) => (current === productId ? null : productId));
  }

  function orderArea(product: Product) {
    if (ratesState.data && promotionState.data) {
      return (
        <OrderForm
          key={product.id}
          product={product}
          rates={ratesState.data}
          freeShippingMinItems={promotionState.data.minItems}
          onStartOver={() => setOpenProductId(null)}
        />
      );
    }

    if (ratesState.error || promotionState.error) {
      return (
        <div className="product-state product-state--error" role="alert">
          <p>تعذر تحضير نموذج الطلب الآن. يرجى المحاولة مرة أخرى.</p>
          <div className="product-state__actions">
            <button
              type="button"
              className="btn btn--outline"
              onClick={() => {
                ratesState.reload();
                promotionState.reload();
              }}
            >
              إعادة المحاولة
            </button>
          </div>
        </div>
      );
    }

    return (
      <p className="product-state" role="status">
        جارٍ تحضير نموذج الطلب…
      </p>
    );
  }

  return (
    <>
      <section className="section home-catalog" aria-label="المنتجات">
        {/* The page is only the catalogue, but it still needs one top-level heading. */}
        <h1 className="visually-hidden">ديباج | شالات أنيقة</h1>

        <div className="container">
          {catalog.loading && (
            <p className="home-catalog__state" role="status">
              جارٍ تحميل المنتجات…
            </p>
          )}

          {catalog.error && (
            <div className="home-catalog__state home-catalog__state--error" role="alert">
              <p>{catalog.error}</p>
              <button type="button" className="btn btn--outline" onClick={catalog.reload}>
                إعادة المحاولة
              </button>
            </div>
          )}

          {!catalog.loading && !catalog.error && products.length === 0 && (
            <div className="home-catalog__state">
              <p>لا توجد منتجات متاحة حاليًا. يمكنك التواصل معنا على واتساب للاستفسار.</p>
              <a
                className="btn btn--outline"
                href={whatsappLink()}
                target="_blank"
                rel="noopener noreferrer"
              >
                تواصل على واتساب
              </a>
            </div>
          )}

          {products.length > 0 && (
            <div className="home-catalog__offers">
              {products.map((product) => (
                <ProductOffer
                  key={product.id}
                  product={product}
                  expanded={openProductId === product.id}
                  onToggle={() => toggleProduct(product.id)}
                >
                  {orderArea(product)}
                </ProductOffer>
              ))}
            </div>
          )}
        </div>
      </section>

      <VariantsShowcase />

      <InspectionSection />

      {/* Renders nothing until the seller adds real feedback in config.ts. */}
      <ReviewsSection reviews={customerReviews} />
    </>
  );
}
