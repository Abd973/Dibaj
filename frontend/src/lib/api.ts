import type { Product } from '../types/product';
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
  AdminCity,
  AdminProduct,
  ProductWritePayload,
  VariantWritePayload,
} from '../types/admin';

/**
 * Base URL of the Spring Boot API. Vite exposes only `VITE_`-prefixed variables
 * and they are public in the built bundle, so never put secrets here.
 */
const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080').replace(/\/+$/, '');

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

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  // FormData sets its own multipart boundary; only JSON bodies get a JSON header.
  if (typeof init.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    // `include` keeps the admin session cookie attached to admin requests.
    response = await fetch(`${BASE_URL}${path}`, { ...init, headers, credentials: 'include' });
  } catch {
    throw new ApiError('تعذر الاتصال بالخادم. تأكد من تشغيل الخادم ومن اتصالك بالإنترنت.', 0);
  }

  if (!response.ok) {
    throw await toApiError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

function jsonBody(payload: unknown): RequestInit {
  return { body: JSON.stringify(payload) };
}

/**
 * Product photos served by the API (relative paths such as `/api/images/7`) need
 * the API origin prepended; external URLs and frontend assets are used as-is.
 */
export function resolveImageUrl(url: string): string {
  return url.startsWith('/api/') ? `${BASE_URL}${url}` : url;
}

export const api = {
  // --- Storefront ---
  getProducts: () => request<Product[]>('/api/products'),
  getProduct: (id: number) => request<Product>(`/api/products/${id}`),
  getShippingRates: () => request<ShippingRate[]>('/api/shipping-rates'),
  /** Cities of one governorate; fetched only after the customer picks it. */
  getCities: (governorate: string) =>
    request<City[]>(`/api/cities?governorate=${encodeURIComponent(governorate)}`),
  getFreeShippingThreshold: () =>
    request<{ minItems: number }>('/api/store-settings/free-shipping-threshold'),
  placeOrder: (payload: PlaceOrderPayload) =>
    request<OrderConfirmation>('/api/orders', { method: 'POST', ...jsonBody(payload) }),

  // --- Admin session ---
  login: (username: string, password: string) =>
    request<void>('/api/admin/login', { method: 'POST', ...jsonBody({ username, password }) }),
  logout: () => request<void>('/api/admin/logout', { method: 'POST' }),
  me: () => request<{ username: string }>('/api/admin/me'),

  // --- Admin orders ---
  listOrders: () => request<OrderSummary[]>('/api/admin/orders'),
  getOrder: (id: number) => request<OrderDetail>(`/api/admin/orders/${id}`),
  updateOrderStatus: (id: number, status: OrderStatus) =>
    request<void>(`/api/admin/orders/${id}/status`, { method: 'PUT', ...jsonBody({ status }) }),

  // --- Admin products ---
  listAllProducts: () => request<AdminProduct[]>('/api/admin/products'),
  createProduct: (payload: ProductWritePayload) =>
    request<AdminProduct>('/api/admin/products', { method: 'POST', ...jsonBody(payload) }),
  updateProduct: (id: number, payload: ProductWritePayload) =>
    request<AdminProduct>(`/api/admin/products/${id}`, { method: 'PUT', ...jsonBody(payload) }),
  setProductActive: (id: number, active: boolean) =>
    request<void>(`/api/admin/products/${id}/active`, {
      method: 'PATCH',
      ...jsonBody({ active }),
    }),
  addVariant: (productId: number, payload: VariantWritePayload) =>
    request<void>(`/api/admin/products/${productId}/variants`, {
      method: 'POST',
      ...jsonBody(payload),
    }),
  updateVariant: (productId: number, variantId: number, payload: VariantWritePayload) =>
    request<void>(`/api/admin/products/${productId}/variants/${variantId}`, {
      method: 'PUT',
      ...jsonBody(payload),
    }),
  deleteVariant: (productId: number, variantId: number) =>
    request<void>(`/api/admin/products/${productId}/variants/${variantId}`, { method: 'DELETE' }),
  uploadImage: (productId: number, file: File, altText: string | null, sortOrder: number) => {
    const body = new FormData();
    body.append('file', file);
    if (altText) {
      body.append('altText', altText);
    }
    body.append('sortOrder', String(sortOrder));
    return request<void>(`/api/admin/products/${productId}/images`, { method: 'POST', body });
  },
  deleteImage: (productId: number, imageId: number) =>
    request<void>(`/api/admin/products/${productId}/images/${imageId}`, { method: 'DELETE' }),

  // --- Admin shipping and settings ---
  listShippingRates: () => request<ShippingRate[]>('/api/admin/shipping-rates'),
  updateShippingRate: (id: number, fee: number, isEnabled: boolean) =>
    request<void>(`/api/admin/shipping-rates/${id}`, {
      method: 'PUT',
      ...jsonBody({ fee, isEnabled }),
    }),
  // --- Admin delivery cities (reference list; shipping fees stay per governorate) ---
  listAdminCities: (governorate: string) =>
    request<AdminCity[]>(`/api/admin/cities?governorate=${encodeURIComponent(governorate)}`),
  createCity: (governorate: string, name: string) =>
    request<AdminCity>('/api/admin/cities', { method: 'POST', ...jsonBody({ governorate, name }) }),
  updateCity: (id: number, name: string, isEnabled: boolean) =>
    request<AdminCity>(`/api/admin/cities/${id}`, {
      method: 'PUT',
      ...jsonBody({ name, isEnabled }),
    }),
  moveCity: (id: number, direction: 'up' | 'down') =>
    request<void>(`/api/admin/cities/${id}/move`, { method: 'PUT', ...jsonBody({ direction }) }),
  deleteCity: (id: number) =>
    request<void>(`/api/admin/cities/${id}`, { method: 'DELETE' }),
  updateFreeShippingThreshold: (minItems: number) =>
    request<void>('/api/admin/store-settings/free-shipping-threshold', {
      method: 'PUT',
      ...jsonBody({ minItems }),
    }),
};
