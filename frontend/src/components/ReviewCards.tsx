import type { ReactNode } from 'react';
import './ReviewsSection.css';

export interface ReviewCardItem {
  key: string | number;
  image: string;
  alt: string;
}

interface ReviewCardsProps {
  items: readonly ReviewCardItem[];
  /** The category strip and the full reviews page lay the cards out differently. */
  className?: string;
  /**
   * Rendered as the last list item. On phones the category strip uses it for
   * «قراءة المزيد», so the link scrolls into view after the last review.
   */
  trailing?: ReactNode;
}

/**
 * The review cards themselves, shared by the category pages and the dedicated
 * «آراء العملاء» page. Presentational only: the caller supplies the source and
 * decides whether to render anything when the list is empty.
 */
export default function ReviewCards({
  items,
  className = 'reviews__list',
  trailing,
}: ReviewCardsProps) {
  return (
    <ul className={className}>
      {items.map((item) => (
        <li key={item.key}>
          <figure className="review-card">
            <img
              className="review-card__image"
              src={item.image}
              alt={item.alt}
              loading="lazy"
            />
          </figure>
        </li>
      ))}
      {trailing && <li className="reviews__more-item">{trailing}</li>}
    </ul>
  );
}
