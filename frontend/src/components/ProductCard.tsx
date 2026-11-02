import type { Product } from '../types/product';
import { formatPrice } from '../lib/format';
import { resolveImageUrl } from '../lib/api';
import { productPath } from '../lib/router';
import './ProductCard.css';

interface ProductCardProps {
  product: Product;
}

/**
 * A catalog tile. The whole card is one link to the product page, so the tap
 * target is the card the customer sees rather than a small button inside it.
 */
export default function ProductCard({ product }: ProductCardProps) {
  const image = product.images[0];

  return (
    <a className="product-card" href={productPath(product.id)}>
      <div className="product-card__media">
        <img
          src={image ? resolveImageUrl(image.url) : '/product-placeholder.svg'}
          alt={image?.alt ?? product.name}
          loading="lazy"
        />
      </div>
      <div className="product-card__body">
        <h3 className="product-card__name">{product.name}</h3>
        {product.description && <p className="product-card__desc">{product.description}</p>}
        <div className="product-card__footer">
          <span className="product-card__price">{formatPrice(product.price)}</span>
          <span className="product-card__cta">اعرض التفاصيل</span>
        </div>
      </div>
    </a>
  );
}
