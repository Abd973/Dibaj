/* Service worker for admin new-order notifications.
 *
 * It lives at `/sw.js` so its scope covers the whole storefront, which is what
 * lets a notification open `/admin/orders` directly. Only the Edge Function
 * sends pushes; this file just displays the message and handles the tap.
 */

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    // A malformed push should still show something rather than nothing.
    payload = {};
  }

  const title = typeof payload.title === 'string' ? payload.title : 'طلب جديد';
  const body = typeof payload.body === 'string' ? payload.body : '';

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/logo-dibaj.png',
      // The same tag replaces an older notice instead of stacking duplicates.
      tag: typeof payload.tag === 'string' ? payload.tag : 'new-order',
      renotify: true,
      data: {
        url: typeof payload.url === 'string' ? payload.url : '/admin/orders',
      },
    }),
  );
});

/* Tapping the notification focuses an open admin tab or opens a new one. */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const target = new URL(
    (event.notification.data && event.notification.data.url) || '/admin/orders',
    self.location.origin,
  ).href;

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      for (const client of windows) {
        if (client.url === target && 'focus' in client) {
          return client.focus();
        }
      }

      if (self.clients.openWindow) {
        return self.clients.openWindow(target);
      }
    })(),
  );
});
