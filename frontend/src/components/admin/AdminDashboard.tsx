import BrandLockup from '../BrandLockup';
import Link from '../Link';
import type { AdminSection } from '../../lib/router';
import OrdersPanel from './OrdersPanel';
import LeadsPanel from './LeadsPanel';
import ProductsPanel from './ProductsPanel';
import ReviewsPanel from './ReviewsPanel';
import ShippingPanel from './ShippingPanel';
import SettingsPanel from './SettingsPanel';

const sections: { id: AdminSection; label: string }[] = [
  { id: 'orders', label: 'الطلبات' },
  { id: 'leads', label: 'طلبات غير مكتملة' },
  { id: 'products', label: 'المنتجات' },
  { id: 'reviews', label: 'آراء العملاء' },
  { id: 'shipping', label: 'الشحن' },
  { id: 'settings', label: 'الإعدادات' },
];

interface AdminDashboardProps {
  /** `null` shows the logo hub; otherwise the chosen section's page. */
  section: AdminSection | null;
}

/**
 * The admin home: a large store logo with one link per section underneath.
 * Each button is a real path (`/admin/orders`, …), so the browser Back button
 * and page refresh keep the seller in the right section.
 */
export default function AdminDashboard({ section }: AdminDashboardProps) {
  if (section) {
    return (
      <div className="admin-section-page">
        <Link className="admin-back" to="/admin">
          <span aria-hidden="true">→</span>
          القائمة
        </Link>

        {section === 'orders' && <OrdersPanel />}
        {section === 'leads' && <LeadsPanel />}
        {section === 'products' && <ProductsPanel />}
        {section === 'reviews' && <ReviewsPanel />}
        {section === 'shipping' && <ShippingPanel />}
        {section === 'settings' && <SettingsPanel />}
      </div>
    );
  }

  return (
    <>
      <h1 className="visually-hidden">لوحة التحكم</h1>

      <div className="admin-hub">
        {/* Decorative: the links below name every destination. */}
        <div className="admin-hub__logo">
          <BrandLockup />
        </div>

        <nav className="admin-hub__actions" aria-label="أقسام لوحة التحكم">
          {sections.map((item) => (
            <Link
              key={item.id}
              className={`admin-hub__btn admin-hub__btn--${item.id}`}
              to={`/admin/${item.id}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
