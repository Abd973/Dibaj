import { useEffect, useRef, useState } from 'react';
import { mockProducts } from '../data/mockProducts';
import ProductCard from '../components/ProductCard';
import OrderForm from '../components/OrderForm';
import { store } from '../config';
import type { Product } from '../types/product';
import './HomePage.css';

export default function HomePage() {
  const products = mockProducts.filter((product) => product.isActive);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const orderRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (selectedProduct) {
      orderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [selectedProduct]);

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

        {products.length === 0 ? (
          <p className="home-catalog__empty">لا توجد منتجات متاحة حاليًا.</p>
        ) : (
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

        <p className="home-catalog__note">
          * بيانات تجريبية مؤقتة للعرض فقط، وسيتم استبدالها ببيانات المتجر الحقيقية.
        </p>
      </section>

      {selectedProduct && (
        <section ref={orderRef} className="home-order" aria-labelledby="order-title">
          <div className="container">
            <h2 id="order-title" className="home-order__title">
              إتمام الطلب
            </h2>
            <OrderForm key={selectedProduct.id} product={selectedProduct} />
          </div>
        </section>
      )}
    </div>
  );
}
