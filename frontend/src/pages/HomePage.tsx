import { useState } from 'react';
import BrandLockup from '../components/BrandLockup';
import Link from '../components/Link';
import { marketing } from '../config';
import './HomePage.css';

type OpenSection = 'about' | 'inspection' | 'shipping';

/**
 * The home page as a brand menu: a large logo followed by the six destinations
 * the seller wants. «نبذة عن ديباج», the inspection policy and shipping expand
 * in place; the two categories and the reviews page are real links.
 *
 * Only one section can be open at a time: opening another collapses the previous
 * one, so the menu never turns into a long wall of text on a phone.
 *
 * Product browsing stays on `/women` and `/men`; those pages keep their own
 * policy and review strip, so nothing here changes them.
 */
export default function HomePage() {
  const [open, setOpen] = useState<OpenSection | null>(null);

  /** Selecting the open section closes it; selecting another swaps to it. */
  function toggle(section: OpenSection) {
    setOpen((current) => (current === section ? null : section));
  }

  const policy = marketing.receivingPolicy;
  const inspection = policy.steps[0];
  const shipping = policy.steps[1];

  return (
    <section className="section home-hub" aria-labelledby="home-title">
      <div className="container home-hub__inner">
        <h1 id="home-title" className="visually-hidden">
          ديباج | شالات باكستانية
        </h1>

        {/* Decorative: the menu and the page heading already name the store. */}
        <div className="home-hub__logo" aria-hidden="true">
          <BrandLockup />
        </div>

        <ul className="home-hub__menu">
          <li className={`home-hub__item${open === 'about' ? ' home-hub__item--open' : ''}`}>
            <button
              type="button"
              id="home-about-toggle"
              className="home-hub__row"
              aria-expanded={open === 'about'}
              aria-controls="home-about-panel"
              onClick={() => toggle('about')}
            >
              <span>نبذة عن ديباج</span>
              <Chevron open={open === 'about'} />
            </button>

            <div
              id="home-about-panel"
              className="home-hub__panel"
              role="region"
              aria-labelledby="home-about-toggle"
              hidden={open !== 'about'}
            >
              <div className="home-about__copy">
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
          </li>

          <li className="home-hub__item">
            <Link className="home-hub__row" to="/men">
              <span>رجالي</span>
              <GoIcon />
            </Link>
          </li>

          <li className="home-hub__item">
            <Link className="home-hub__row" to="/women">
              <span>حريمي</span>
              <GoIcon />
            </Link>
          </li>

          <li className={`home-hub__item${open === 'inspection' ? ' home-hub__item--open' : ''}`}>
            <button
              type="button"
              id="home-inspection-toggle"
              className="home-hub__row"
              aria-expanded={open === 'inspection'}
              aria-controls="home-inspection-panel"
              onClick={() => toggle('inspection')}
            >
              <span>سياسة الاستلام والمعاينة</span>
              <Chevron open={open === 'inspection'} />
            </button>

            <div
              id="home-inspection-panel"
              className="home-hub__panel"
              role="region"
              aria-labelledby="home-inspection-toggle"
              hidden={open !== 'inspection'}
            >
              <p className="home-hub__lead">{policy.intro}</p>
              <h2 className="home-hub__panel-title">{inspection.title}</h2>
              <p className="home-hub__text">{inspection.text}</p>
              <p className="home-hub__note">
                <span aria-hidden="true">✓</span>
                {inspection.note}
              </p>
            </div>
          </li>

          <li className={`home-hub__item${open === 'shipping' ? ' home-hub__item--open' : ''}`}>
            <button
              type="button"
              id="home-shipping-toggle"
              className="home-hub__row"
              aria-expanded={open === 'shipping'}
              aria-controls="home-shipping-panel"
              onClick={() => toggle('shipping')}
            >
              <span>الشحن</span>
              <Chevron open={open === 'shipping'} />
            </button>

            <div
              id="home-shipping-panel"
              className="home-hub__panel"
              role="region"
              aria-labelledby="home-shipping-toggle"
              hidden={open !== 'shipping'}
            >
              <h2 className="home-hub__panel-title">{shipping.title}</h2>
              <p className="home-hub__text">{shipping.text}</p>
              <p className="home-hub__text">{marketing.product.faq[1].answer}</p>
              <p className="home-hub__note">
                <span aria-hidden="true">✓</span>
                {shipping.note}
              </p>
            </div>
          </li>

          <li className="home-hub__item">
            <Link className="home-hub__row" to="/reviews">
              <span>آراء العملاء</span>
              <GoIcon />
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      className={`home-hub__chevron${open ? ' home-hub__chevron--open' : ''}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

/** The page is RTL, so “open” points left. */
function GoIcon() {
  return (
    <svg
      className="home-hub__go"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </svg>
  );
}
