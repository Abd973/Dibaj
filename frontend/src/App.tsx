import { useEffect } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import CategoryPage from './pages/CategoryPage';
import ReviewsPage from './pages/ReviewsPage';
import AdminPage from './pages/AdminPage';
import { useRoute } from './lib/router';
import { captureOrderSource } from './lib/orderSource';
import './App.css';

export default function App() {
  const route = useRoute();

  // A new route should start at the top of the page, like a normal navigation.
  // Reading `?src=` here also catches a tracked link opened or restored on any path.
  useEffect(() => {
    captureOrderSource();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [route]);

  if (route.name === 'admin') {
    return <AdminPage />;
  }

  return (
    <div className="app-shell">
      <Header />
      <main className="app-main">
        {route.name === 'category' ? (
          <CategoryPage key={route.category} category={route.category} />
        ) : route.name === 'reviews' ? (
          <ReviewsPage />
        ) : (
          <HomePage />
        )}
      </main>
      <Footer />
    </div>
  );
}
