import { useEffect, useState } from 'react';

/**
 * Tiny hash-based router.
 *
 * Hash routes (`#/products/2`) work on any static host without rewrite rules,
 * which matters while the hosting provider is still undecided. Switching to
 * real paths later only touches this file and the links below.
 */
export type Route =
  | { name: 'home' }
  | { name: 'product'; productId: number }
  | { name: 'admin' };

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#/, '').replace(/^\/+/, '');

  if (path === 'admin' || path.startsWith('admin/')) {
    return { name: 'admin' };
  }

  const productMatch = /^products\/(\d+)$/.exec(path);
  if (productMatch) {
    return { name: 'product', productId: Number(productMatch[1]) };
  }

  return { name: 'home' };
}

export function productPath(productId: number): string {
  return `#/products/${productId}`;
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
