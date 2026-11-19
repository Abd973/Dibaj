import { phoneLink, store, whatsappLink } from '../config';
import { FacebookIcon, MessengerIcon, PhoneIcon, WhatsAppIcon } from './ContactIcons';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div className="site-footer__contact">
          <p className="site-footer__heading">تواصل معنا</p>

          <nav className="site-footer__actions" aria-label="تواصل معنا">
            <a
              className="site-footer__icon site-footer__icon--whatsapp"
              href={whatsappLink()}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="واتساب"
              title="واتساب"
            >
              <WhatsAppIcon />
            </a>
            <a
              className="site-footer__icon site-footer__icon--phone"
              href={phoneLink()}
              aria-label={`اتصال هاتفي على ${store.phoneDisplay}`}
              title={`اتصل بنا: ${store.phoneDisplay}`}
            >
              <PhoneIcon />
            </a>
            <a
              className="site-footer__icon site-footer__icon--messenger"
              href={store.messengerUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="ماسنجر"
              title="ماسنجر"
            >
              <MessengerIcon />
            </a>
            <a
              className="site-footer__icon site-footer__icon--facebook"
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
      </div>

      <div className="container site-footer__bottom">
        <p dir="ltr">
          <bdi dir="rtl"> مكتب صناع الجودة للتوريدات.</bdi>
        </p>
      </div>
    </footer>
  );
}
