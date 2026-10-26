import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import AdminLogin from '../components/admin/AdminLogin';
import AdminDashboard from '../components/admin/AdminDashboard';
import { store } from '../config';
import './AdminPage.css';

type Session =
  | { status: 'checking' }
  | { status: 'anonymous' }
  | { status: 'authenticated'; username: string };

export default function AdminPage() {
  const [session, setSession] = useState<Session>({ status: 'checking' });

  useEffect(() => {
    let cancelled = false;

    api
      .me()
      .then((me) => {
        if (!cancelled) {
          setSession({ status: 'authenticated', username: me.username });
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

  async function handleLogout() {
    try {
      await api.logout();
    } finally {
      setSession({ status: 'anonymous' });
    }
  }

  return (
    <div className="admin">
      <header className="admin-header">
        <div className="container admin-header__inner">
          <div>
            <p className="admin-header__eyebrow">لوحة التحكم</p>
            <h1 className="admin-header__title">{store.nameAr}</h1>
          </div>
          <div className="admin-header__actions">
            <a className="admin-header__link" href="#/">
              المتجر
            </a>
            {session.status === 'authenticated' && (
              <button type="button" className="btn btn--outline" onClick={handleLogout}>
                تسجيل الخروج
              </button>
            )}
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
            onSuccess={(username) => setSession({ status: 'authenticated', username })}
          />
        )}

        {session.status === 'authenticated' && (
          <AdminDashboard username={session.username} />
        )}
      </main>
    </div>
  );
}
