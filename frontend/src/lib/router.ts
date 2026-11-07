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
export type Route = { name: 'home' } | { name: 'admin' };

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#/, '').replace(/^\/+/, '');

  if (path === 'admin' || path.startsWith('admin/')) {
    return { name: 'admin' };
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
