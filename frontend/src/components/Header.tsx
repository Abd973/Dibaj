import { phoneLink, store, whatsappLink } from '../config';
import BrandLockup from './BrandLockup';
import Link from './Link';
import { FacebookIcon, MessengerIcon, PhoneIcon, WhatsAppIcon } from './ContactIcons';
import './Header.css';

export default function Header() {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link to="/" className="site-header__brand" aria-label={store.nameAr}>
          <BrandLockup className="brand-lockup--header" markOnly />
        </Link>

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
            className="site-header__icon site-header__icon--phone"
            href={phoneLink()}
            aria-label={`اتصال هاتفي على ${store.phoneDisplay}`}
            title={`اتصل بنا: ${store.phoneDisplay}`}
          >
            <PhoneIcon />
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
          <a
            className="site-header__icon site-header__icon--facebook"
            href={store.facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="صفحة ديباج على فيسبوك"
            title="فيسبوك"
          >
            <FacebookIcon />
          </a>
        </nav>
      </div>
    </header>
  );
}
