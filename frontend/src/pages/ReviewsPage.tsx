import { useCallback } from 'react';
import ReviewCards from '../components/ReviewCards';
import { customerReviews, marketing } from '../config';
import { api } from '../lib/api';
import { useApiData } from '../lib/useApiData';
import './ReviewsPage.css';

/**
 * The dedicated home-page reviews page.
 *
 * Reviews added from the dashboard live in the database. Until the seller adds
 * the first one, the page falls back to the existing screenshots on the category
 * pages so it is never blank on launch. Once a managed review exists, it is the
 * only source — deleting the last managed review brings the fallback back.
 */
export default function ReviewsPage() {
  const loadReviews = useCallback(() => api.getReviews(), []);
  const reviews = useApiData(loadReviews);

  const managed = reviews.data ?? [];
  const fallback = customerReviews
    .filter((review) => Boolean(review.image))
    .map((review, index) => ({
      key: `fallback-${index}`,
      image: review.image as string,
      alt: review.imageAlt ?? '',
    }));

  const items =
    managed.length > 0
      ? managed.map((review) => ({
          key: review.id,
          image: review.url,
          alt: review.altText,
        }))
      : fallback;

  return (
    <section className="section reviews-page" aria-labelledby="reviews-page-title">
      <div className="container">
        <header className="reviews-page__head">
          <h1 id="reviews-page-title" className="reviews-page__title">
            {marketing.reviewsPage.title}
          </h1>
          <p className="reviews-page__intro">{marketing.reviewsPage.intro}</p>
        </header>

        {items.length > 0 && <ReviewCards items={items} className="reviews-page__list" />}

        {items.length === 0 && reviews.loading && (
          <p className="reviews-page__state" role="status">
            جارٍ تحميل الآراء…
          </p>
        )}

        {items.length === 0 && !reviews.loading && (
          <div className="reviews-page__state">
            <p>لا توجد آراء منشورة حاليًا.</p>
            {reviews.error && (
              <button type="button" className="btn btn--outline" onClick={reviews.reload}>
                إعادة المحاولة
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
