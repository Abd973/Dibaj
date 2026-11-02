import { useState } from 'react';
import CitiesPanel from './CitiesPanel';
import OrdersPanel from './OrdersPanel';
import ProductsPanel from './ProductsPanel';
import ShippingPanel from './ShippingPanel';
import SettingsPanel from './SettingsPanel';

type TabId = 'orders' | 'products' | 'shipping' | 'cities' | 'settings';

const tabs: { id: TabId; label: string }[] = [
  { id: 'orders', label: 'الطلبات' },
  { id: 'products', label: 'المنتجات' },
  { id: 'shipping', label: 'الشحن' },
  { id: 'cities', label: 'المدن' },
  { id: 'settings', label: 'الإعدادات' },
];

interface AdminDashboardProps {
  username: string;
}

export default function AdminDashboard({ username }: AdminDashboardProps) {
  const [tab, setTab] = useState<TabId>('orders');

  return (
    <>
      <p className="admin-muted">مرحبًا، {username}.</p>

      <nav className="admin-tabs" aria-label="أقسام لوحة التحكم">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            className={'admin-tabs__tab' + (tab === item.id ? ' admin-tabs__tab--active' : '')}
            aria-current={tab === item.id ? 'page' : undefined}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {tab === 'orders' && <OrdersPanel />}
      {tab === 'products' && <ProductsPanel />}
      {tab === 'shipping' && <ShippingPanel />}
      {tab === 'cities' && <CitiesPanel />}
      {tab === 'settings' && <SettingsPanel />}
    </>
  );
}
