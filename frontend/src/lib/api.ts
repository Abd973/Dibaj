import type { Product, ProductCategory } from '../types/product';
import type {
  City,
  OrderConfirmation,
  OrderDetail,
  OrderStatus,
  OrderSummary,
  PlaceOrderPayload,
  ShippingRate,
} from '../types/order';
import type {
  AdminProduct,
  ProductWritePayload,
  VariantWritePayload,
} from '../types/admin';
import type { Review } from '../types/review';
import type { CheckoutLead, CheckoutLeadDetail, LeadTag, SaveLeadPayload } from '../types/lead';
import { supabase } from './supabase';

/**
 * The whole API is one Supabase Edge Function. `VITE_SUPABASE_URL` is public by
 * design (it ships in the bundle), and the function URL is derived from it.
 */
const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL ?? '').replace(/\/+$/, '');
const BASE_URL = `${SUPABASE_URL}/functions/v1/api`;

/** A failed API call, carrying the safe message and field errors the server returned. */
export class ApiError extends Error {
  readonly status: number;
  readonly fields: Record<string, string>;

  constructor(message: string, status: number, fields: Record<string, string> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

async function toApiError(response: Response): Promise<ApiError> {
  let message = 'حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.';
  let fields: Record<string, string> = {};

  try {
    const body = (await response.json()) as { error?: string; fields?: Record<string, string> };
    if (typeof body.error === 'string' && body.error) {
      message = body.error;
    }
    if (body.fields) {
      fields = body.fields;
    }
  } catch {
    // Non-JSON error body: keep the generic message.
  }

  if (response.status === 401) {
    message = 'انتهت الجلسة أو بيانات الدخول غير صحيحة.';
  }

  return new ApiError(message, response.status, fields);
}

interface RequestOptions {
  /** Attach the Supabase access token; every /admin route needs it. */
  auth?: boolean;
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  options: RequestOptions = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  // FormData sets its own multipart boundary; only JSON bodies get a JSON header.
  if (typeof init.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }

  if (options.auth) {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) {
      throw new ApiError('انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى.', 401);
    }
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, { ...init, headers });
  } catch {
    throw new ApiError('تعذر الاتصال بالخادم. تأكد من اتصالك بالإنترنت.', 0);
  }

  if (!response.ok) {
    throw await toApiError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const body = await response.text();
  return (body ? JSON.parse(body) : undefined) as T;
}

function jsonBody(payload: unknown): RequestInit {
  return { body: JSON.stringify(payload) };
}

/**
 * Product photo URLs are absolute Storage URLs, so they are used as-is; relative
 * paths (older data or static assets) still get the Supabase origin prepended.
 */
export function resolveImageUrl(url: string): string {
  if (/^https?:\/\//i.test(url) || url.startsWith('data:') || url.startsWith('/')) {
    return url;
  }
  return `${SUPABASE_URL}${url}`;
}

export const api = {
  // --- Storefront ---
  getProducts: (category: ProductCategory) =>
    request<Product[]>(`/products?category=${encodeURIComponent(category)}`),
  getProduct: (id: number) => request<Product>(`/products/${id}`),
  getShippingRates: () => request<ShippingRate[]>('/shipping-rates'),
  /** Cities of one governorate; fetched only after the customer picks it. */
  getCities: (governorate: string) =>
    request<City[]>(`/cities?governorate=${encodeURIComponent(governorate)}`),
  getFreeShippingThreshold: () =>
    request<{ minItems: number }>('/store-settings/free-shipping-threshold'),
  /** Customer screenshots managed from the dashboard; may be empty. */
  getReviews: () => request<Review[]>('/reviews'),
  placeOrder: (payload: PlaceOrderPayload) =>
    request<OrderConfirmation>('/orders', { method: 'POST', ...jsonBody(payload) }),
  /**
   * Best-effort abandoned-checkout lead. `keepalive` lets the request finish
   * while the page closes; failures are ignored by the caller.
   */
  saveLead: (payload: SaveLeadPayload, keepalive = false) =>
    request<void>('/leads', { method: 'POST', keepalive, ...jsonBody(payload) }),

  // --- Admin session (Supabase Auth) ---
  login: async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      throw new ApiError('بيانات الدخول غير صحيحة.', 401);
    }

    // A Supabase session is not authorization: confirm the allow-list before
    // handing the dashboard a logged-in state it cannot actually use.
    try {
      await request<{ email: string }>('/admin/me', {}, { auth: true });
    } catch (cause) {
      await supabase.auth.signOut();
      throw cause;
    }
  },
  logout: async () => {
    await supabase.auth.signOut();
  },
  me: async () => {
    // Verified on the server too: a valid Supabase session is not enough unless
    // the user is listed in public.admins.
    return request<{ email: string }>('/admin/me', {}, { auth: true });
  },

  // --- Admin orders ---
  listOrders: () => request<OrderSummary[]>('/admin/orders', {}, { auth: true }),
  getOrder: (id: number) => request<OrderDetail>(`/admin/orders/${id}`, {}, { auth: true }),
  updateOrderStatus: (id: number, status: OrderStatus) =>
    request<void>(`/admin/orders/${id}/status`, { method: 'PUT', ...jsonBody({ status }) }, { auth: true }),
  deleteOrder: (id: number) =>
    request<void>(`/admin/orders/${id}`, { method: 'DELETE' }, { auth: true }),

  // --- Admin incomplete forms (shown inside the orders list) ---
  listLeads: () => request<CheckoutLead[]>('/admin/leads', {}, { auth: true }),
  getLead: (id: number) => request<CheckoutLeadDetail>(`/admin/leads/${id}`, {}, { auth: true }),
  updateLeadTag: (id: number, tag: LeadTag) =>
    request<void>(`/admin/leads/${id}/tag`, { method: 'PUT', ...jsonBody({ tag }) }, { auth: true }),
  deleteLead: (id: number) =>
    request<void>(`/admin/leads/${id}`, { method: 'DELETE' }, { auth: true }),

  // --- Admin new-order push notifications ---
  getPushPublicKey: () =>
    request<{ publicKey: string }>('/admin/push/public-key', {}, { auth: true }),
  subscribeToPush: (subscription: {
    endpoint: string;
    keys: { p256dh: string; auth: string };
  }) =>
    request<void>(
      '/admin/push/subscribe',
      { method: 'POST', ...jsonBody(subscription) },
      { auth: true },
    ),
  unsubscribeFromPush: (endpoint: string) =>
    request<void>(
      '/admin/push/subscribe',
      { method: 'DELETE', ...jsonBody({ endpoint }) },
      { auth: true },
    ),

  // --- Admin products ---
  listAllProducts: () => request<AdminProduct[]>('/admin/products', {}, { auth: true }),
  createProduct: (payload: ProductWritePayload) =>
    request<AdminProduct>('/admin/products', { method: 'POST', ...jsonBody(payload) }, { auth: true }),
  updateProduct: (id: number, payload: ProductWritePayload) =>
    request<AdminProduct>(`/admin/products/${id}`, { method: 'PUT', ...jsonBody(payload) }, { auth: true }),
  deleteProduct: (id: number) =>
    request<void>(`/admin/products/${id}`, { method: 'DELETE' }, { auth: true }),
  setProductActive: (id: number, active: boolean) =>
    request<void>(
      `/admin/products/${id}/active`,
      { method: 'PATCH', ...jsonBody({ active }) },
      { auth: true },
    ),
  addVariant: (productId: number, payload: VariantWritePayload) =>
    request<void>(
      `/admin/products/${productId}/variants`,
      { method: 'POST', ...jsonBody(payload) },
      { auth: true },
    ),
  updateVariant: (productId: number, variantId: number, payload: VariantWritePayload) =>
    request<void>(
      `/admin/products/${productId}/variants/${variantId}`,
      { method: 'PUT', ...jsonBody(payload) },
      { auth: true },
    ),
  deleteVariant: (productId: number, variantId: number) =>
    request<void>(
      `/admin/products/${productId}/variants/${variantId}`,
      { method: 'DELETE' },
      { auth: true },
    ),
  uploadImage: (productId: number, file: File, altText: string | null, sortOrder: number) => {
    const body = new FormData();
    body.append('file', file);
    if (altText) {
      body.append('altText', altText);
    }
    body.append('sortOrder', String(sortOrder));
    return request<void>(
      `/admin/products/${productId}/images`,
      { method: 'POST', body },
      { auth: true },
    );
  },
  deleteImage: (productId: number, imageId: number) =>
    request<void>(
      `/admin/products/${productId}/images/${imageId}`,
      { method: 'DELETE' },
      { auth: true },
    ),

  // --- Admin home-page reviews ---
  uploadReview: (file: File) => {
    const body = new FormData();
    body.append('file', file);
    return request<void>('/admin/reviews', { method: 'POST', body }, { auth: true });
  },
  deleteReview: (id: number) =>
    request<void>(`/admin/reviews/${id}`, { method: 'DELETE' }, { auth: true }),

  // --- Admin shipping and settings ---
  listShippingRates: () => request<ShippingRate[]>('/admin/shipping-rates', {}, { auth: true }),
  updateShippingRate: (id: number, fee: number, isEnabled: boolean) =>
    request<void>(
      `/admin/shipping-rates/${id}`,
      { method: 'PUT', ...jsonBody({ fee, isEnabled }) },
      { auth: true },
    ),
  updateFreeShippingThreshold: (minItems: number) =>
    request<void>(
      '/admin/store-settings/free-shipping-threshold',
      { method: 'PUT', ...jsonBody({ minItems }) },
      { auth: true },
    ),
};
