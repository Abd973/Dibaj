import { api } from './api';

/**
 * Browser-side half of the admin new-order notifications.
 *
 * The Edge Function stores one subscription per admin device and sends the
 * pushes; this module only asks for permission, registers the service worker,
 * and hands the browser's subscription to the API. Web push requires HTTPS
 * (localhost is the only exception), and Android Chrome supports it without
 * installing the app.
 */

/** What the toggle can show on this browser. */
export type PushState = 'unsupported' | 'denied' | 'subscribed' | 'idle';

/** Thrown by `enablePush` when the browser cannot subscribe at all. */
export const PUSH_UNSUPPORTED = 'PUSH_UNSUPPORTED';
/** Thrown by `enablePush` when the admin (or browser) refuses permission. */
export const PUSH_DENIED = 'PUSH_DENIED';

function supported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

/** Converts the server's base64url VAPID key to the bytes `subscribe()` needs. */
function urlBase64ToBytes(value: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

async function activeSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.getRegistration('/');
  return registration ? registration.pushManager.getSubscription() : null;
}

export async function pushState(): Promise<PushState> {
  if (!supported()) {
    return 'unsupported';
  }
  if (Notification.permission === 'denied') {
    return 'denied';
  }
  return (await activeSubscription()) ? 'subscribed' : 'idle';
}

/**
 * Asks for permission, subscribes this browser, and stores the subscription on
 * the server. Calling it again reuses the existing subscription and only
 * refreshes its server-side row.
 */
export async function enablePush(): Promise<void> {
  if (!supported()) {
    throw new Error(PUSH_UNSUPPORTED);
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error(PUSH_DENIED);
  }

  // The public key identifies this store's VAPID key pair. It is fetched only
  // after permission is granted, so a browser that refuses never calls the API.
  const { publicKey } = await api.getPushPublicKey();

  const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToBytes(publicKey),
    }));

  const json = subscription.toJSON();
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
    throw new Error('PUSH_BAD_SUBSCRIPTION');
  }

  await api.subscribeToPush({
    endpoint: json.endpoint,
    keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
  });
}

/**
 * Removes this browser's subscription from the server and from the browser.
 * The local unsubscribe runs even if the API call fails, so the phone really
 * stops receiving notices; the stale server row is cleaned up on the next send.
 */
export async function disablePush(): Promise<void> {
  if (!supported()) {
    return;
  }

  const subscription = await activeSubscription();
  if (!subscription) {
    return;
  }

  try {
    await api.unsubscribeFromPush(subscription.endpoint);
  } finally {
    await subscription.unsubscribe();
  }
}
