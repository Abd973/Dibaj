import type { AnchorHTMLAttributes, MouseEvent } from 'react';
import { navigate } from '../lib/router';

interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  /** Internal path, e.g. `/women` or `/admin/products`. */
  to: string;
}

/**
 * Internal link that changes the route without a full page reload.
 *
 * It is still a real `<a href>`: middle-click, Ctrl/Cmd-click and "open in new
 * tab" keep working, and the server sees a normal request, which the SPA
 * fallback rewrites to `index.html`.
 */
export default function Link({ to, onClick, ...rest }: LinkProps) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);

    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();
    navigate(to);
  }

  return <a {...rest} href={to} onClick={handleClick} />;
}
