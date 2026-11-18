import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useRoute } from '../lib/router';
import Link from '../components/Link';
import AdminLogin from '../components/admin/AdminLogin';
import AdminDashboard from '../components/admin/AdminDashboard';
import './AdminPage.css';

type Session =
  | { status: 'checking' }
  | { status: 'anonymous' }
  | { status: 'authenticated' };

export default function AdminPage() {
  const [session, setSession] = useState<Session>({ status: 'checking' });
  const route = useRoute();
  const section = route.name === 'admin' ? route.section : null;

  useEffect(() => {
    let cancelled = false;

    api
      .me()
      .then(() => {
        if (!cancelled) {
          setSession({ status: 'authenticated' });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSession({ status: 'anonymous' });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="admin">
      <header className="admin-header">
        <div className="container admin-header__inner">
          <Link className="admin-header__store" to="/">
            <StoreIcon />
            عرض المتجر
          </Link>
        </div>
      </header>

      <main className="container admin-main">
        {session.status === 'checking' && (
          <p className="admin-muted" role="status">
            جارٍ التحقق من الجلسة…
          </p>
        )}

        {session.status === 'anonymous' && (
          <AdminLogin onSuccess={() => setSession({ status: 'authenticated' })} />
        )}

        {session.status === 'authenticated' && (
          <AdminDashboard section={section} />
        )}
      </main>
    </div>
  );
}

/** A small storefront outline for the «عرض المتجر» link. */
function StoreIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4.5 4h15L21 9.5H3L4.5 4Z" />
      <path d="M3 9.5a2.5 2.5 0 0 0 4.5 0 2.5 2.5 0 0 0 4.5 0 2.5 2.5 0 0 0 4.5 0 2.5 2.5 0 0 0 4.5 0" />
      <path d="M4.5 12v7.5h15V12" />
      <path d="M9.5 19.5V15h5v4.5" />
    </svg>
  );
}
