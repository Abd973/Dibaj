import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import BrandLockup from '../components/BrandLockup';
import AdminLogin from '../components/admin/AdminLogin';
import AdminDashboard from '../components/admin/AdminDashboard';
import { store } from '../config';
import './AdminPage.css';

type Session =
  | { status: 'checking' }
  | { status: 'anonymous' }
  | { status: 'authenticated'; email: string };

export default function AdminPage() {
  const [session, setSession] = useState<Session>({ status: 'checking' });

  useEffect(() => {
    let cancelled = false;

    api
      .me()
      .then((me) => {
        if (!cancelled) {
          setSession({ status: 'authenticated', email: me.email });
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
          {/*
           * The same lockup as the storefront header. In RTL it is the first
           * child, so it sits on the right exactly like the shop's logo.
           */}
          <div className="admin-header__brand">
            <BrandLockup />
            <div className="admin-header__heading">
              <p className="admin-header__eyebrow">{store.nameAr}</p>
              <h1 className="admin-header__title">لوحة التحكم</h1>
            </div>
          </div>
          <div className="admin-header__actions">
            <a className="admin-header__link" href="#/">
              المتجر
            </a>
          </div>
        </div>
      </header>

      <main className="container admin-main">
        {session.status === 'checking' && (
          <p className="admin-muted" role="status">
            جارٍ التحقق من الجلسة…
          </p>
        )}

        {session.status === 'anonymous' && (
          <AdminLogin
            onSuccess={(email) => setSession({ status: 'authenticated', email })}
          />
        )}

        {session.status === 'authenticated' && (
          <AdminDashboard email={session.email} />
        )}
      </main>
    </div>
  );
}
