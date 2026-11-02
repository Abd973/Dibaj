import { store, whatsappLink } from '../config';
import './Footer.css';

const currentYear = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div className="site-footer__brand">
          <img
            src="/logo.png"
            alt={store.nameAr}
            className="site-footer__logo"
            width="36"
            height="48"
          />
          <div>
            <p className="site-footer__name">{store.nameAr}</p>
            <p className="site-footer__tagline">{store.tagline}</p>
          </div>
        </div>

        <div className="site-footer__contact">
          <p className="site-footer__heading">تحتاج مساعدة قبل الطلب؟</p>
          <div className="site-footer__actions">
            <a
              className="btn btn--ghost"
              href={whatsappLink()}
              target="_blank"
              rel="noopener noreferrer"
            >
              واتساب
            </a>
            <a
              className="btn btn--ghost"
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
        <p className="site-footer__note">الأسعار بالجنيه المصري · الدفع عند الاستلام</p>
      </div>
    </footer>
  );
}
