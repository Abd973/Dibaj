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
 *
 * On phones the cards sit in a swipeable row (see ReviewsSection.css); the
 * screenshots are shown in place and are not links, so a tap never opens a new
 * tab.
 */
export default function ReviewsSection({ reviews }: ReviewSectionProps) {
  if (reviews.length === 0) {
    return null;
  }

  return (
    <section className="section reviews" aria-labelledby="reviews-title">
      <div className="container">
        <h2 id="reviews-title" className="reviews__title">
          آراء عملائنا
        </h2>

        <ul className="reviews__list">
          {reviews.map((review, index) => (
            <li key={`${index}`}>
              <figure className="review-card">
                {review.image && (
                  <img
                    className="review-card__image"
                    src={review.image}
                    alt={review.imageAlt ?? ''}
                    loading="lazy"
                  />
                )}

                {/* <figcaption className="review-card__name">العميل</figcaption> */}
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
