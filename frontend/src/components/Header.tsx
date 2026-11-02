import { store, whatsappLink } from '../config';
import './Header.css';

export default function Header() {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <a href="#/" className="site-header__brand" aria-label={store.nameAr}>
          <img
            src="/logo.png"
            alt={store.nameAr}
            className="site-header__logo"
            width="36"
            height="48"
          />
          <span className="site-header__name">{store.nameAr}</span>
        </a>

        <nav className="site-header__nav" aria-label="روابط المتجر">
          <a
            className="btn btn--ghost site-header__cta"
            href={whatsappLink()}
            target="_blank"
            rel="noopener noreferrer"
          >
            واتساب
          </a>
        </nav>
      </div>
    </header>
  );
}
