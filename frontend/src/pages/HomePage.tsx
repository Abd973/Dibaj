import ProductCard from '../components/ProductCard';
import TrustStrip from '../components/TrustStrip';
import { marketing, whatsappLink } from '../config';
import { api, resolveImageUrl } from '../lib/api';
import { useApiData } from '../lib/useApiData';
import './HomePage.css';

function scrollToCatalog() {
  document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export default function HomePage() {
  const catalog = useApiData(api.getProducts);
  const products = catalog.data ?? [];
  const heroImage = products.find((product) => product.images.length > 0)?.images[0];

  return (
    <div className="home">
      <section className="home-hero">
        <div className="container home-hero__inner">
          <div className="home-hero__copy">
            <span className="eyebrow">{marketing.homeHero.eyebrow}</span>
            <h1 className="home-hero__title">{marketing.homeHero.title}</h1>
            <p className="home-hero__lead">{marketing.homeHero.lead}</p>
            <div className="home-hero__actions">
              <button type="button" className="btn btn--primary btn--lg" onClick={scrollToCatalog}>
                {marketing.homeHero.primaryCta}
              </button>
              <a
                className="btn btn--ghost btn--lg"
                href={whatsappLink()}
                target="_blank"
                rel="noopener noreferrer"
              >
                {marketing.homeHero.secondaryCta}
              </a>
            </div>
          </div>

          {heroImage && (
            <div className="home-hero__media">
              <img src={resolveImageUrl(heroImage.url)} alt={heroImage.alt} />
            </div>
          )}
        </div>
      </section>

      <TrustStrip />

      <section id="catalog" className="section home-catalog" aria-labelledby="catalog-title">
        <div className="container">
          <div className="section__head">
            <span className="eyebrow">المجموعة</span>
            <h2 id="catalog-title">اختر شالك</h2>
            <p className="section__lead">
              لكل شال صفحته الخاصة: التفاصيل، الألوان المتاحة، والطلب — كلها في مكان واحد.
            </p>
          </div>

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
            <div className="home-catalog__grid">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
