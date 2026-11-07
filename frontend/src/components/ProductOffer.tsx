import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
import ProductGallery from './ProductGallery';
import type { Product } from '../types/product';
import { marketing } from '../config';
import { formatPrice } from '../lib/format';
import './ProductOffer.css';

interface ProductOfferProps {
  product: Product;
  /** Only the open offer renders its order area; the rest stay collapsed. */
  expanded: boolean;
  onToggle: () => void;
  /** The order form for this product, mounted only while expanded. */
  children: ReactNode;
}

/**
 * One product in the catalogue: photos, name, description, price and the
 * «اطلب الآن» button that opens the order form underneath the card, so a
 * customer never leaves the page to buy.
 */
export default function ProductOffer({ product, expanded, onToggle, children }: ProductOfferProps) {
  const panelId = useId();
  const formRef = useRef<HTMLDivElement | null>(null);

  // Bring the freshly opened form into view, the same way tapping a link to a
  // product page used to land on the top of that page.
  useEffect(() => {
    if (expanded) {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [expanded]);

  return (
    <article className="offer" data-expanded={expanded || undefined}>
      <div className="offer__inner">
        <div className="offer__media">
          <ProductGallery key={product.id} images={product.images} productName={product.name} />
        </div>

        <div className="offer__body">
          <h3 className="offer__name">{product.name}</h3>
          {product.description && <p className="offer__desc">{product.description}</p>}
          {product.variants.length > 0 && (
            <p className="offer__colors">
              الألوان المتاحة: {product.variants.map((variant) => variant.name).join('، ')}
            </p>
          )}

          <div className="offer__footer">
            <span className="offer__price">{formatPrice(product.price)}</span>
            <button
              type="button"
              className="btn btn--primary btn--lg"
              aria-expanded={expanded}
              aria-controls={expanded ? panelId : undefined}
              onClick={onToggle}
            >
              {expanded ? 'إغلاق النموذج' : marketing.product.primaryCta}
            </button>
          </div>
        </div>
      </div>

      {expanded && (
        <div className="offer__form" id={panelId} ref={formRef}>
          {children}
        </div>
      )}
    </article>
  );
}
