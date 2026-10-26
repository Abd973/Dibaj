import type { Product } from '../types/product';
import { formatPrice } from '../lib/format';
import { resolveImageUrl } from '../lib/api';
import './ProductCard.css';

interface ProductCardProps {
  product: Product;
  selected: boolean;
  onSelect: (product: Product) => void;
}

export default function ProductCard({ product, selected, onSelect }: ProductCardProps) {
  const image = product.images[0];

  return (
    <article className={'product-card' + (selected ? ' product-card--selected' : '')}>
      <div className="product-card__media">
        <img
          src={image ? resolveImageUrl(image.url) : '/product-placeholder.svg'}
          alt={image?.alt ?? product.name}
          loading="lazy"
        />
      </div>
      <div className="product-card__body">
        <h3 className="product-card__name">{product.name}</h3>
        <p className="product-card__price">{formatPrice(product.price)}</p>
        <button
          type="button"
          className="btn btn--primary product-card__cta"
          onClick={() => onSelect(product)}
        >
          اطلب الآن
        </button>
      </div>
    </article>
  );
}
