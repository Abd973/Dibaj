import { useEffect } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import ProductPage from './pages/ProductPage';
import AdminPage from './pages/AdminPage';
import { useRoute } from './lib/router';
import './App.css';

export default function App() {
  const route = useRoute();

  // A new route should start at the top of the page, like a normal navigation.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [route]);

  if (route.name === 'admin') {
    return <AdminPage />;
  }

  return (
    <div className="app-shell">
      <Header />
      <main className="app-main">
        {route.name === 'product' ? (
          <ProductPage productId={route.productId} />
        ) : (
          <HomePage />
        )}
      </main>
      <Footer />
    </div>
  );
}
