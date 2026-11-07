import { store, whatsappLink } from '../config';
import { MessengerIcon, WhatsAppIcon } from './ContactIcons';
import './Header.css';

export default function Header() {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <a href="#/" className="site-header__brand" aria-label={store.nameAr}>
          <img
            src="/logo-dibaj.png"
            alt={store.nameAr}
            className="site-header__logo"
            width="30"
            height="36"
          />
          <span className="site-header__name">{store.nameEn}</span>
        </a>

        <nav className="site-header__nav" aria-label="تواصل معنا">
          <a
            className="site-header__icon site-header__icon--whatsapp"
            href={whatsappLink()}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="واتساب"
            title="واتساب"
          >
            <WhatsAppIcon />
          </a>
          <a
            className="site-header__icon site-header__icon--messenger"
            href={store.messengerUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="ماسنجر"
            title="ماسنجر"
          >
            <MessengerIcon />
          </a>
        </nav>
      </div>
    </header>
  );
}
