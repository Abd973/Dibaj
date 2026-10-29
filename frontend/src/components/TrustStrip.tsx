import { marketing } from '../config';
import './TrustStrip.css';

function CashIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
      <circle cx="12" cy="12" r="2.6" />
      <path d="M6 9.5v.01M18 14.5v.01" strokeLinecap="round" />
    </svg>
  );
}

function TruckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M2.5 7.5h10v9h-10z" />
      <path d="M12.5 11h4l3 3v2.5h-7z" />
      <circle cx="6.5" cy="18" r="1.8" />
      <circle cx="16.5" cy="18" r="1.8" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M2.5 12s3.6-6 9.5-6 9.5 6 9.5 6-3.6 6-9.5 6-9.5-6-9.5-6z" />
      <circle cx="12" cy="12" r="2.6" />
    </svg>
  );
}

/** Icons are matched to the trust items by position: payment, delivery, inspection. */
const icons = [CashIcon, TruckIcon, EyeIcon];

export default function TrustStrip() {
  return (
    <section className="trust" aria-label="مزايا الشراء">
      <div className="container trust__inner">
        {marketing.product.trust.map((item, index) => {
          const Icon = icons[index] ?? CashIcon;

          return (
            <div className="trust__item" key={item.title}>
              <span className="trust__icon">
                <Icon />
              </span>
              <div>
                <p className="trust__title">{item.title}</p>
                <p className="trust__text">{item.text}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
