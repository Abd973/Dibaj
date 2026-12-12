/**
 * Order link attribution.
 *
 * A shared link can carry `?src=<code>`, e.g.
 * `https://dibaj.trade/women?src=cs`. The code is remembered for the browsing
 * session and sent with the next order, so internal navigation (which replaces
 * the URL with a clean path) does not lose it.
 *
 * This is only a label for the dashboard. It never affects prices, availability,
 * or who can see an order.
 */
const STORAGE_KEY = 'dibaj.orderSource';

/** Lowercase, starts with a letter/digit, 32 characters max. */
const SOURCE_PATTERN = /^[a-z0-9][a-z0-9_-]{0,31}$/;

/** Query parameter used in shared links. Change it here to rename the tag. */
export const ORDER_SOURCE_PARAM = 'src';

/** Reads `?src=` from the current URL and remembers it for this tab/session. */
export function captureOrderSource(): void {
  try {
    const raw = new URLSearchParams(window.location.search).get(ORDER_SOURCE_PARAM);
    if (raw === null) {
      return;
    }

    const source = raw.trim().toLowerCase();
    if (SOURCE_PATTERN.test(source)) {
      window.sessionStorage.setItem(STORAGE_KEY, source);
    }
  } catch {
    // Storage can be unavailable (for example private mode); attribution is optional.
  }
}

/** The remembered source code, or null when this visit has none. */
export function currentOrderSource(): string | null {
  try {
    const source = window.sessionStorage.getItem(STORAGE_KEY);
    return source && SOURCE_PATTERN.test(source) ? source : null;
  } catch {
    return null;
  }
}
