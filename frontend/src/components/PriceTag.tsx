import { formatPrice } from '../lib/format';
import './PriceTag.css';

interface PriceTagProps {
  /** The amount the customer pays. */
  price: number;
  /** Optional "before" price; rendered crossed out only when above `price`. */
  compareAtPrice: number | null;
  /** Extra class for the surrounding context (e.g. a card's price style). */
  className?: string;
}

/**
 * Shows the charged price, plus — when the seller set an offer — the old price
 * crossed out after «بدل», e.g. «٧٥٠ ج.م. بدل ٨٥٠ ج.م.».
 *
 * Kept as one component so the storefront card and the order form can never
 * disagree about when the struck-through price is shown.
 */
export default function PriceTag({ price, compareAtPrice, className }: PriceTagProps) {
  const showCompareAt = compareAtPrice !== null && compareAtPrice > price;

  return (
    <span className={className ? `price-tag ${className}` : 'price-tag'}>
      <span className="price-tag__now">{formatPrice(price)}</span>
      {showCompareAt && (
        <>
          <span className="price-tag__instead">بدل</span>
          <s className="price-tag__was">{formatPrice(compareAtPrice)}</s>
        </>
      )}
    </span>
  );
}
