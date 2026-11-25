import type { CustomerReview } from '../config';
import Link from './Link';
import ReviewCards from './ReviewCards';

export interface ReviewSectionProps {
  reviews: readonly CustomerReview[];
}

/**
 * «آراء العملاء» — the review strip on the category pages.
 *
 * Renders nothing while `reviews` is empty. The seller may not have feedback to
 * show yet, and an empty box (or an invented testimonial) would be worse than no
 * section at all — see `customerReviews` in config.ts.
 *
 * The home experience has its own dedicated `/reviews` page, backed by records
 * the seller manages in the dashboard. This component intentionally keeps using
 * the category-page list so changing one does not change the other; the
 * «قراءة المزيد» link is the bridge to the full reviews page.
 */
export default function ReviewsSection({ reviews }: ReviewSectionProps) {
  const items = reviews
    .filter((review) => Boolean(review.image))
    .map((review, index) => ({
      key: `review-${index}`,
      image: review.image as string,
      alt: review.imageAlt ?? '',
    }));

  if (items.length === 0) {
    return null;
  }

  return (
    <section className="section reviews" aria-labelledby="reviews-title">
      <div className="container">
        <h2 id="reviews-title" className="reviews__title">
          آراء عملائنا
        </h2>

        {/* Phones get the link as the last swipe item, right after the reviews. */}
        <ReviewCards items={items} trailing={<MoreLink />} />

        {/* Desktop shows it below the grid instead. */}
        <div className="reviews__more">
          <MoreLink />
        </div>
      </div>
    </section>
  );
}

function MoreLink() {
  return (
    <Link className="btn btn--outline" to="/reviews">
      قراءة المزيد
    </Link>
  );
}
