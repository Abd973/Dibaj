import { store } from '../config';
import './Header.css';

export default function Header() {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <a href="/" className="site-header__brand" aria-label={store.nameAr}>
          <img
            src="/logo.png"
            alt={store.nameAr}
            className="site-header__logo"
            width="36"
            height="48"
          />
        </a>
      </div>
    </header>
  );
}
