import { store, whatsappLink } from '../config';
import BrandLockup from './BrandLockup';
import { MessengerIcon, WhatsAppIcon } from './ContactIcons';
import './Footer.css';

const currentYear = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div className="site-footer__brand">
          <BrandLockup className="brand-lockup--footer" />
        </div>

        <div className="site-footer__contact">
          <p className="site-footer__heading">تواصل معنا</p>
          <div className="site-footer__actions">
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
              className="site-footer__icon site-footer__icon--messenger"
              href={store.messengerUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="ماسنجر"
              title="ماسنجر"
            >
              <MessengerIcon />
            </a>
          </div>
        </div>
      </div>

      <div className="container site-footer__bottom">
        <p dir="ltr">
          {/* <bdi dir="ltr">© {currentYear}</bdi>
          {" "} */}
          <bdi dir="rtl"> مكتب صناع الجودة للتوريدات.</bdi>  
        </p>
      </div>
    </footer>
  );
}
