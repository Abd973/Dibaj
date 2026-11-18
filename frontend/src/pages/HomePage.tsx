import Link from '../components/Link';
import InspectionSection from '../components/InspectionSection';
import ReviewsSection from '../components/ReviewsSection';
import { customerReviews, marketing } from '../config';
import type { ProductCategory } from '../types/product';
import './HomePage.css';

/** حريمي is the main collection, so it comes first. */
const CATEGORY_ORDER: ProductCategory[] = ['women', 'men'];

/**
 * The home page: the two shop entries, the seller's story, the
 * receiving/shipping policy, and real customer feedback. Product browsing
 * happens on the category pages, so there is no catalogue or hero here.
 */
export default function HomePage() {
  return (
    <>
      <section className="section home-categories" aria-labelledby="home-title">
        {/* The page needs one top-level heading, even without a visible hero. */}
        <h1 id="home-title" className="visually-hidden">
          ديباج | شالات باكستانية
        </h1>

        <div className="container">
          <div className="home-categories__grid">
            {CATEGORY_ORDER.map((categoryKey) => {
              const category = marketing.categories[categoryKey];

              return (
                <Link
                  key={categoryKey}
                  to={`/${categoryKey}`}
                  className={`category-card category-card--${categoryKey}`}
                >
                  <img
                    className="category-card__image"
                    src={category.image}
                    alt={category.imageAlt}
                  />
                  <span className="category-card__label">{category.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section
        className="section section--soft home-about"
        id="about"
        aria-labelledby="home-about-title"
      >
        <div className="container home-about__inner">
          <div className="home-about__copy">
            <span className="eyebrow">من نحن</span>
            <h2 id="home-about-title">{marketing.about.title}</h2>

            {marketing.about.paragraphs.map((paragraph, index) => (
              <p
                key={paragraph}
                className={index === 0 ? 'home-about__lead' : 'home-about__text'}
              >
                {paragraph}
              </p>
            ))}
          </div>

          <ul className="home-about__stats">
            {marketing.about.stats.map((stat) => (
              <li key={stat.label} className="home-about__stat">
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <InspectionSection />

      {/* Renders nothing until the seller adds real feedback in config.ts. */}
      <ReviewsSection reviews={customerReviews} />
    </>
  );
}
