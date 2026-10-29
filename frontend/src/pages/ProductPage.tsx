import { useCallback, useEffect, useRef, useState } from 'react';
import OrderForm from '../components/OrderForm';
import ProductGallery from '../components/ProductGallery';
import TrustStrip from '../components/TrustStrip';
import { marketing, whatsappLink } from '../config';
import { api } from '../lib/api';
import { formatPrice } from '../lib/format';
import { useApiData } from '../lib/useApiData';
import './ProductPage.css';

interface ProductPageProps {
  productId: number;
}

/**
 * Long-form sales page in one narrow column: photo, pitch, price, button, then
 * details, inspection, reviews, FAQ and the order form — the structure the
 * reference store uses, with our own copy and brand colours.
 */
export default function ProductPage({ productId }: ProductPageProps) {
  const loadProduct = useCallback(() => api.getProduct(productId), [productId]);
  const productState = useApiData(loadProduct);
  const ratesState = useApiData(api.getShippingRates);
  const promotionState = useApiData(api.getFreeShippingThreshold);

  const product = productState.data;
  const [showStickyCta, setShowStickyCta] = useState(false);
  const orderSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    document.title = product ? `${product.name} | ديباج` : 'ديباج | شالات أنيقة';
  }, [product]);

  // Show the mobile CTA bar only while the order form is out of view.
  useEffect(() => {
    const target = orderSectionRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => setShowStickyCta(!entry.isIntersecting),
      { rootMargin: '0px 0px -15% 0px' },
    );
    observer.observe(target);

    return () => observer.disconnect();
  }, [product]);

  function scrollToOrder() {
    orderSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  if (productState.loading) {
    return (
      <div className="product-page">
        <p className="product-state" role="status">
          جارٍ تحميل المنتج…
        </p>
      </div>
    );
  }

  if (productState.error || !product) {
    // The API answers with English server messages; show customer-facing Arabic
    // copy here instead of echoing them.
    const notFound = productState.errorStatus === 404;

    return (
      <div className="product-page">
        <div className="product-state product-state--error" role="alert">
          <p>
            {notFound
              ? 'هذا المنتج غير متوفر حاليًا أو تم إيقافه.'
              : 'تعذر تحميل المنتج الآن. يرجى المحاولة مرة أخرى.'}
          </p>
          <div className="product-state__actions">
            {!notFound && (
              <button type="button" className="btn btn--outline" onClick={productState.reload}>
                إعادة المحاولة
              </button>
            )}
            <a className="btn btn--ghost" href="#/">
              العودة إلى المتجر
            </a>
          </div>
        </div>
      </div>
    );
  }

  const freeShippingMinItems = promotionState.data?.minItems ?? 0;
  const shippingText =
    freeShippingMinItems > 0
      ? `مجاني عند طلب ${freeShippingMinItems} قطع أو أكثر`
      : 'يُحسب حسب المحافظة';
  const details = [
    ...marketing.product.details,
    ...(product.variants.length > 0
      ? [{ title: 'الألوان المتاحة', text: product.variants.map((variant) => variant.name).join('، ') }]
      : []),
  ];

  return (
    <div className="product-page">
      <section className="sales-hero" aria-labelledby="product-title">
        <div className="sales-column">
          <div className="sales-hero__meta">
            <span className="badge">{marketing.product.availability}</span>
            <span className="eyebrow">{marketing.product.eyebrow}</span>
          </div>

          <h1 id="product-title" className="sales-hero__title">
            {product.name}
          </h1>
          <p className="sales-hero__tagline">{marketing.product.tagline}</p>

          <ProductGallery key={product.id} images={product.images} productName={product.name} />

          {product.description && <p className="sales-hero__lead">{product.description}</p>}

          <dl className="sales-spec">
            <div className="sales-spec__row">
              <dt>السعر</dt>
              <dd>{formatPrice(product.price)}</dd>
            </div>
            <div className="sales-spec__row">
              <dt>الشحن</dt>
              <dd>{shippingText}</dd>
            </div>
          </dl>

          <button
            type="button"
            className="btn btn--primary btn--lg btn--block sales-hero__cta"
            onClick={scrollToOrder}
          >
            {marketing.product.primaryCta}
          </button>
          <p className="sales-hero__reassurance">{marketing.product.reassurance}</p>

          <div className="sales-hero__links">
            <a
              className="btn btn--ghost"
              href={whatsappLink(`مرحبًا، أستفسر عن ${product.name}`)}
              target="_blank"
              rel="noopener noreferrer"
            >
              {marketing.product.secondaryCta}
            </a>
          </div>
        </div>
      </section>

      <TrustStrip />

      <section className="sales-section" aria-labelledby="details-title">
        <div className="sales-column">
          <h2 id="details-title" className="sales-section__title">
            تفاصيل تفرق
          </h2>
          <p className="sales-section__lead">
            مش مجرد شال: كل تفصيلة فيه مختارة عشان يبقى مريح وشكله راقي مع أي إطلالة.
          </p>

          <ol className="sales-features">
            {details.map((detail, index) => (
              <li className="sales-feature" key={detail.title}>
                <span className="sales-feature__num">{index + 1}</span>
                <div>
                  <h3 className="sales-feature__title">{detail.title}</h3>
                  <p className="sales-feature__text">{detail.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="sales-band" aria-labelledby="inspection-title">
        <div className="sales-column">
          <h2 id="inspection-title" className="sales-band__title">
            {marketing.product.inspection.title}
          </h2>
          <p className="sales-band__text">{marketing.product.inspection.text}</p>
        </div>
      </section>

      {marketing.product.reviews.length > 0 && (
        <section className="sales-section" aria-labelledby="reviews-title">
          <div className="sales-column">
            <h2 id="reviews-title" className="sales-section__title">
              آراء العملاء
            </h2>
            <div className="sales-reviews">
              {marketing.product.reviews.map((review) => (
                <blockquote className="sales-review" key={review.name}>
                  <p>{review.text}</p>
                  <footer>{review.name}</footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="sales-section" aria-labelledby="faq-title">
        <div className="sales-column">
          <h2 id="faq-title" className="sales-section__title">
            أسئلة شائعة
          </h2>

          <div className="sales-faq">
            {marketing.product.faq.map((item) => (
              <details className="sales-faq__item" key={item.question}>
                <summary>{item.question}</summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section
        className="sales-section sales-order"
        id="order"
        ref={orderSectionRef}
        aria-labelledby="order-title"
      >
        <div className="sales-column">
          <h2 id="order-title" className="sales-section__title">
            {marketing.product.closing.title}
          </h2>
          <p className="sales-section__lead">{marketing.product.closing.text}</p>

          <div className="sales-order__price">
            <span>{product.name}</span>
            <strong>{formatPrice(product.price)}</strong>
          </div>

          {ratesState.data && promotionState.data ? (
            <OrderForm
              key={product.id}
              product={product}
              rates={ratesState.data}
              freeShippingMinItems={promotionState.data.minItems}
            />
          ) : ratesState.error || promotionState.error ? (
            <div className="product-state product-state--error" role="alert">
              <p>تعذر تحضير نموذج الطلب الآن. يرجى المحاولة مرة أخرى.</p>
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
          ) : (
            <p className="product-state" role="status">
              جارٍ تحضير نموذج الطلب…
            </p>
          )}
        </div>
      </section>

      {showStickyCta && (
        <div className="product-sticky">
          <div className="product-sticky__price">
            <span>السعر</span>
            <strong>{formatPrice(product.price)}</strong>
          </div>
          <button type="button" className="btn btn--primary" onClick={scrollToOrder}>
            {marketing.product.primaryCta}
          </button>
        </div>
      )}
    </div>
  );
}
