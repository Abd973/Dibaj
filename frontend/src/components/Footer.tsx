import { store, whatsappLink } from '../config';
import './Footer.css';

const currentYear = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div className="site-footer__brand">
          <img
            src="/logo-placeholder.svg"
            alt={store.nameAr}
            className="site-footer__logo"
            width="160"
            height="43"
          />
          <p className="site-footer__tagline">{store.tagline}</p>
        </div>

        <div className="site-footer__contact">
          <p className="site-footer__heading">تحتاج مساعدة؟ تواصل معنا</p>
          <div className="site-footer__actions">
            <a
              className="btn btn--outline"
              href={whatsappLink()}
              target="_blank"
              rel="noopener noreferrer"
            >
              واتساب
            </a>
            <a
              className="btn btn--outline"
              href={store.messengerUrl || '#'}
              target="_blank"
              rel="noopener noreferrer"
            >
              ماسنجر
            </a>
          </div>
        </div>
      </div>

      <div className="container site-footer__bottom">
        <p>
          © {currentYear} {store.nameAr} — جميع الحقوق محفوظة.
        </p>
      </div>
    </footer>
  );
}
