import { store } from '../config';
import './BrandLockup.css';

interface BrandLockupProps {
  /** Extra class, e.g. `brand-lockup--footer` for the dark footer sizing. */
  className?: string;
}

/**
 * The store's brand lockup: the Arabic calligraphy mark, the DIBAJ wordmark in
 * a Roman inscriptional serif set in flat antique champagne gold (#A97E52), and
 * the English descriptor beneath it. The header and footer share this component
 * so the two lockups can never drift apart.
 */
export default function BrandLockup({ className }: BrandLockupProps) {
  return (
    <span className={className ? `brand-lockup ${className}` : 'brand-lockup'}>
      {/* Decorative: the words beside it name the store. */}
      <img className="brand-lockup__mark" src="/logo-dibaj.png" alt="" width="30" height="36" />
      <span className="brand-lockup__name">{store.nameEn}</span>
      <span className="brand-lockup__tagline">{store.taglineEn}</span>
    </span>
  );
}
