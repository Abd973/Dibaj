import { store } from '../config';
import './BrandLockup.css';

interface BrandLockupProps {
  /** Extra class, e.g. `brand-lockup--header` for the header's mark-only sizing. */
  className?: string;
  /** Header variant: only the calligraphy mark, without either wordmark. */
  markOnly?: boolean;
}

/**
 * The store's brand lockup: the Arabic calligraphy mark and the DIBAJ wordmark in
 * a Roman inscriptional serif set in flat antique champagne gold (#A97E52), with
 * the English descriptor beneath it. The header uses the `markOnly` variant so
 * the top-right corner shows just the mark; the home and admin hubs keep the
 * full lockup.
 */
export default function BrandLockup({ className, markOnly = false }: BrandLockupProps) {
  return (
    <span className={className ? `brand-lockup ${className}` : 'brand-lockup'}>
      {/* Decorative: the surrounding link or heading names the store. */}
      <img className="brand-lockup__mark" src="/logo-dibaj.png" alt="" width="30" height="36" />
      {!markOnly && (
        <>
          <span className="brand-lockup__name">{store.nameEn}</span>
          <span className="brand-lockup__tagline">{store.taglineEn}</span>
        </>
      )}
    </span>
  );
}
