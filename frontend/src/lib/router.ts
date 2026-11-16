import { useEffect, useState } from 'react';

/**
 * Tiny hash-based router.
 *
 * Hash routes (`#/admin`) work on any static host without rewrite rules, which
 * matters while the hosting provider is still undecided. Switching to real
 * paths later only touches this file and the links below.
 *
 * The store used to give every product its own page (`#/products/2`). Products
 * are ordered on the home page now, so those older links fall through to it
 * instead of landing on a dead route.
 */
export type AdminSection = 'orders' | 'products' | 'shipping' | 'settings';

export type Route = { name: 'home' } | { name: 'admin'; section: AdminSection | null };

const ADMIN_SECTIONS: AdminSection[] = ['orders', 'products', 'shipping', 'settings'];

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#/, '').replace(/^\/+/, '');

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

  return { name: 'home' };
}

/** Navigate without reloading; a hash change is picked up by `useRoute`. */
export function navigate(path: string): void {
  window.location.hash = path;
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash));

  useEffect(() => {
    const handleChange = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener('hashchange', handleChange);
    return () => window.removeEventListener('hashchange', handleChange);
  }, []);

  return route;
}
