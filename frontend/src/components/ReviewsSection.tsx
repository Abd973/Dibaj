import type { CustomerReview } from '../config';

import './ReviewsSection.css';

export interface ReviewSectionProps {
  reviews: readonly CustomerReview[];
}

/**
 * «آراء العملاء» — real customer feedback at the end of the storefront.
 *
 * Renders nothing while `reviews` is empty. The seller may not have feedback to
 * show yet, and an empty box (or an invented testimonial) would be worse than no
 * section at all — see `customerReviews` in config.ts.
 *
 * A review can be a quote, a photo/screenshot, or both, because feedback often
 * arrives as a WhatsApp screenshot rather than as text to retype.
 */
export default function ReviewsSection({ reviews }: ReviewSectionProps) {
  if (reviews.length === 0) {
    return null;
  }

  return (
    <section className="section reviews" aria-labelledby="reviews-title">
      <div className="container">
        <h2 id="reviews-title" className="reviews__title">
          آراء العملاء
        </h2>

        <ul className="reviews__list">
          {reviews.map((review, index) => (
            <li key={`${review.name}-${index}`}>
              <figure className="review-card">
                {review.image && (
                  // Feedback screenshots are small in a card, so the image opens
                  // full size in a new tab.
                  <a
                    className="review-card__media"
                    href={review.image}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`عرض صورة رأي ${review.name}`}
                  >
                    <img
                      className="review-card__image"
                      src={review.image}
                      alt={review.imageAlt ?? ''}
                      loading="lazy"
                    />
                  </a>
                )}

                {review.text && (
                  <blockquote className="review-card__quote">{review.text}</blockquote>
                )}

                <figcaption className="review-card__name">{review.name}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
