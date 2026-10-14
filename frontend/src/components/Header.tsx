import { store } from '../config';
import './Header.css';

export default function Header() {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <a href="/" className="site-header__brand" aria-label={store.nameAr}>
          <img
            src="/logo-placeholder.svg"
            alt={store.nameAr}
            className="site-header__logo"
            width="160"
            height="43"
          />
        </a>
      </div>
    </header>
  );
}
