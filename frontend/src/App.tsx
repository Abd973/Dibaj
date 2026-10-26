import { useEffect, useState } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import AdminPage from './pages/AdminPage';
import './App.css';

/**
 * Tiny hash-based router: `#/admin` opens the dashboard, anything else shows the
 * storefront. A hash route keeps working on any static host without rewrites.
 */
function useRoute(): string {
  const [route, setRoute] = useState(() => window.location.hash.replace(/^#/, ''));

  useEffect(() => {
    const handleChange = () => setRoute(window.location.hash.replace(/^#/, ''));
    window.addEventListener('hashchange', handleChange);
    return () => window.removeEventListener('hashchange', handleChange);
  }, []);

  return route;
}

export default function App() {
  const route = useRoute();

  if (route.startsWith('/admin')) {
    return <AdminPage />;
  }

  return (
    <div className="app-shell">
      <Header />
      <main className="app-main">
        <HomePage />
      </main>
      <Footer />
    </div>
  );
}
