import type { Product } from '../types/product';
import { formatPrice } from '../lib/format';
import './ProductCard.css';

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const image = product.images[0];

  return (
    <article className="product-card">
      <div className="product-card__media">
        <img
          src={image?.url ?? '/product-placeholder.svg'}
          alt={image?.alt ?? product.name}
          loading="lazy"
        />
      </div>
      <div className="product-card__body">
        <h3 className="product-card__name">{product.name}</h3>
        <p className="product-card__price">{formatPrice(product.price)}</p>
      </div>
    </article>
  );
}
