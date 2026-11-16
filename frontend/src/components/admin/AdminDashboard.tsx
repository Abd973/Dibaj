import BrandLockup from '../BrandLockup';
import type { AdminSection } from '../../lib/router';
import OrdersPanel from './OrdersPanel';
import ProductsPanel from './ProductsPanel';
import ShippingPanel from './ShippingPanel';
import SettingsPanel from './SettingsPanel';

const sections: { id: AdminSection; label: string }[] = [
  { id: 'orders', label: 'الطلبات' },
  { id: 'products', label: 'المنتجات' },
  { id: 'shipping', label: 'الشحن' },
  { id: 'settings', label: 'الإعدادات' },
];

interface AdminDashboardProps {
  /** `null` shows the logo hub; otherwise the chosen section's page. */
  section: AdminSection | null;
}

/**
 * The admin home: a large store logo with the four section links in a 2×2 grid
 * underneath. Reading order in RTL puts «الطلبات» on the top right. Each button
 * is a hash link (`#/admin/orders`, …), so the browser Back button and page
 * refresh keep the seller in the right section.
 */
export default function AdminDashboard({ section }: AdminDashboardProps) {
  if (section) {
    return (
      <div className="admin-section-page">
        <a className="admin-back" href="#/admin">
          <span aria-hidden="true">→</span>
          القائمة
        </a>

        {section === 'orders' && <OrdersPanel />}
        {section === 'products' && <ProductsPanel />}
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
            <a
              key={item.id}
              className={`admin-hub__btn admin-hub__btn--${item.id}`}
              href={`#/admin/${item.id}`}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>
    </>
  );
}
