import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
import ProductGallery from './ProductGallery';
import PriceTag from './PriceTag';
import type { Product } from '../types/product';
import { marketing } from '../config';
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
 * customer never leaves the page to buy. While the form is open the button is
 * hidden; opening another product's form closes this one.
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


          <div className={`offer__footer${expanded ? ' offer__footer--solo' : ''}`}>
            {/*
             * RTL flex puts the first child on the right. The main CTA goes
             * there so it sits under the customer's right thumb on phones. It
             * disappears once the form is open, leaving only the price.
             */}
            {!expanded && (
              <button
                type="button"
                className="btn btn--primary btn--lg"
                onClick={onToggle}
              >
                {marketing.product.primaryCta}
              </button>
            )}
            <PriceTag
              className="offer__price"
              price={product.price}
              compareAtPrice={product.compareAtPrice}
            />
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
