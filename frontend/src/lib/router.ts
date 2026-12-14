import { useEffect, useState } from 'react';
import type { ProductCategory } from '../types/product';

/**
 * Tiny history-based router.
 *
 * The storefront uses real paths (`/`, `/women`, `/men`) because the seller's
 * ads and the custom domain expect links like `dibaj.trade/women`. The host has
 * to serve `index.html` for those paths; that is configured in
 * `frontend/wrangler.jsonc` (Cloudflare) and `frontend/vercel.json` (Vercel).
 *
 * Older links used a hash (`#/admin`, `#/products/2`). Hash routes are still
 * understood so a bookmarked dashboard keeps working, but new links always use
 * real paths.
 */
export type AdminSection = 'orders' | 'leads' | 'products' | 'reviews' | 'shipping' | 'settings';

export type Route =
  | { name: 'home' }
  | { name: 'category'; category: ProductCategory }
  | { name: 'reviews' }
  | { name: 'admin'; section: AdminSection | null };

const ADMIN_SECTIONS: AdminSection[] = [
  'orders',
  'leads',
  'products',
  'reviews',
  'shipping',
  'settings',
];

/** Turns a clean path (`/women`, `admin/orders`, …) into a route. */
function parsePath(value: string): Route {
  const path = value.replace(/^\/+/, '').replace(/\/+$/, '');

  if (path === 'men' || path === 'women') {
    return { name: 'category', category: path };
  }

  if (path === 'reviews') {
    return { name: 'reviews' };
  }

  if (path === 'admin') {
    return { name: 'admin', section: null };
  }

  if (path.startsWith('admin/')) {
    const section = path.slice('admin/'.length);
    return {
      name: 'admin',
      section: ADMIN_SECTIONS.includes(section as AdminSection)
        ? (section as AdminSection)
        : null,
    };
  }

  // Includes the old `#/products/<id>` links: the catalogue lives on a category
  // page now, so there is no single product page to restore.
  return { name: 'home' };
}

/**
 * Only known legacy hash routes are read from the fragment. In-page anchors such
 * as `#about` therefore do not accidentally navigate away from the current page.
 */
function legacyHashPath(hash: string): string | null {
  const path = hash.replace(/^#/, '').replace(/^\/+/, '').replace(/\/+$/, '');
  if (!path) return null;
  if (path === 'men' || path === 'women') return path;
  if (path === 'reviews') return path;
  if (path === 'admin' || path.startsWith('admin/')) return path;
  if (path === 'products' || path.startsWith('products/')) return path;
  return null;
}

export function parseRoute(pathname: string, hash: string): Route {
  return parsePath(legacyHashPath(hash) ?? pathname);
}

/** Navigate without reloading; the route change is picked up by `useRoute`. */
export function navigate(path: string): void {
  const target = path.startsWith('/') ? path : `/${path}`;

  if (window.location.pathname === target && !window.location.hash) {
    return;
  }

  window.history.pushState({}, '', target);
  window.dispatchEvent(new Event('routechange'));
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() =>
    parseRoute(window.location.pathname, window.location.hash),
  );

  useEffect(() => {
    const handleChange = () =>
      setRoute(parseRoute(window.location.pathname, window.location.hash));

    // `popstate` covers Back/Forward; `routechange` comes from `navigate()`;
    // `hashchange` keeps legacy `#/admin` bookmarks working.
    window.addEventListener('popstate', handleChange);
    window.addEventListener('routechange', handleChange);
    window.addEventListener('hashchange', handleChange);
    return () => {
      window.removeEventListener('popstate', handleChange);
      window.removeEventListener('routechange', handleChange);
      window.removeEventListener('hashchange', handleChange);
    };
  }, []);

  return route;
}
