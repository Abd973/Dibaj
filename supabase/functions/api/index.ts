/**
 * The store's whole HTTP API, served as one Supabase Edge Function.
 *
 * Why one function instead of one per resource: the frontend already speaks a
 * path-based REST API (`/products`, `/admin/orders`, …), so a single router
 * keeps that contract and needs a single deployment. Public routes need no
 * token; every `/admin/*` route verifies the caller's Supabase JWT *and* that
 * the user is listed in `public.admins`.
 *
 * Secrets: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are injected by Supabase.
 * ALLOWED_ORIGINS (comma separated) narrows CORS to the deployed frontend.
 */
import { createClient } from 'jsr:@supabase/supabase-js@2'
import * as webpush from 'jsr:@negrel/webpush@0.5.0'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

const db = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
})

const ORDER_STATUSES = ['NEW', 'CONTACTING', 'CONFIRMED', 'RECEIVED', 'REJECTED', 'NO_SHOW']
/** Seller-visible tags for incomplete forms shown in the orders list. */
const LEAD_TAGS = ['INCOMPLETE', 'COMPLETED']
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const BUCKET = 'product-images'
const REVIEW_BUCKET = 'review-images'

// ---------------------------------------------------------------------------
// HTTP plumbing
// ---------------------------------------------------------------------------

class HttpError extends Error {
  status: number
  fields?: Record<string, string>

  constructor(status: number, message: string, fields?: Record<string, string>) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

type Result = { status?: number; body?: unknown }

const LOCAL_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173']

function corsHeaders(requestOrigin: string | null): Record<string, string> {
  const configured = (Deno.env.get('ALLOWED_ORIGINS') ?? '')
    .split(',')
    .map((value) => value.trim().replace(/\/+$/, ''))
    .filter(Boolean)
  const allowed = [...LOCAL_ORIGINS, ...configured]
  const origin = requestOrigin && allowed.includes(requestOrigin) ? requestOrigin : allowed[0]

  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
}

function json(body: unknown, status: number, origin: string | null): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), 'Content-Type': 'application/json; charset=utf-8' },
  })
}

/** PostgREST/Storage failures are logged without customer data, then hidden. */
function internal(operation: string, error: unknown): never {
  console.error(`[api] ${operation} failed`, error)
  throw new HttpError(500, 'حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.')
}

function requireRows<T>(operation: string, data: T[] | null, error: unknown): T[] {
  if (error) internal(operation, error)
  return data ?? []
}

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')
const bool = (value: unknown, fallback = false): boolean =>
  typeof value === 'boolean' ? value : fallback
const num = (value: unknown): number | null => {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : null
}
const int = (value: unknown): number | null => {
  const parsed = num(value)
  return parsed !== null && Number.isInteger(parsed) ? parsed : null
}

/** The two storefront catalogue pages. Every product belongs to exactly one. */
type ProductCategory = 'men' | 'women'
const isProductCategory = (value: string): value is ProductCategory =>
  value === 'men' || value === 'women'

/**
 * Egyptian mobile numbers, normalized to the local 11-digit form `01xxxxxxxxx`.
 *
 * Customers type the same number with `+20`, `0020`, spaces/dashes, or without
 * the leading zero. Normalizing here keeps the stored value consistent and lets
 * the database's 11-digit constraint stay strict. Returns null for anything
 * that is not a valid Egyptian mobile number.
 */
function normalizeEgyptianPhone(value: string): string | null {
  let digits = value.replace(/\D/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2)
  if (digits.startsWith('20')) digits = digits.slice(2)
  if (digits.length === 10 && digits.startsWith('1')) digits = `0${digits}`
  return /^01\d{9}$/.test(digits) ? digits : null
}

function pathId(value: string | undefined): number {
  const id = int(value)
  if (id === null || id < 1) throw new HttpError(404, 'العنصر غير موجود.')
  return id
}

function assertLength(fields: Record<string, string>, key: string, value: string, max: number, label: string) {
  if (value.length === 0) {
    fields[key] = `يرجى إدخال ${label}.`
  } else if (value.length > max) {
    fields[key] = `${label} أطول من المسموح (${max} حرفًا).`
  }
}

const SOURCE_PATTERN = /^[a-z0-9][a-z0-9_-]{0,31}$/
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * The optional `?src=` label from the order link, e.g. `cs` or `owner-fb`.
 *
 * It is untrusted input and only ever a label. An invalid value is dropped
 * rather than failing the order, so a malformed marketing link can never stop a
 * customer from buying.
 */
function orderSource(value: unknown): string | null {
  const source = text(value).trim().toLowerCase()
  return SOURCE_PATTERN.test(source) ? source : null
}

// ---------------------------------------------------------------------------
// Serializers — snake_case rows become the camelCase contract the UI expects
// ---------------------------------------------------------------------------

type Row = Record<string, unknown>

const storageUrl = (bucket: string, storagePath: string): string =>
  `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${storagePath
    .split('/')
    .map(encodeURIComponent)
    .join('/')}`

const imageUrl = (storagePath: string): string => storageUrl(BUCKET, storagePath)

function publicProduct(product: Row, variants: Row[], images: Row[]) {
  return {
    id: product.id,
    name: product.name,
    description: product.description ?? '',
    price: Number(product.price),
    compareAtPrice: product.compare_at_price === null ? null : Number(product.compare_at_price),
    category: product.category,
    isActive: product.is_active,
    variants: variants
      .filter((variant) => variant.product_id === product.id && variant.is_active)
      .map((variant) => ({ id: variant.id, name: variant.name })),
    images: images
      .filter((image) => image.product_id === product.id)
      .sort((a, b) => Number(a.sort_order) - Number(b.sort_order))
      .map((image) => ({
        url: imageUrl(String(image.storage_path)),
        alt: image.alt_text ?? '',
      })),
  }
}

function adminProduct(product: Row, variants: Row[], images: Row[]) {
  return {
    id: product.id,
    name: product.name,
    description: product.description ?? '',
    price: Number(product.price),
    compareAtPrice: product.compare_at_price === null ? null : Number(product.compare_at_price),
    category: product.category,
    isActive: product.is_active,
    variants: variants
      .filter((variant) => variant.product_id === product.id)
      .sort((a, b) => Number(a.sort_order) - Number(b.sort_order))
      .map((variant) => ({
        id: variant.id,
        name: variant.name,
        isActive: variant.is_active,
        sortOrder: variant.sort_order,
      })),
    images: images
      .filter((image) => image.product_id === product.id)
      .sort((a, b) => Number(a.sort_order) - Number(b.sort_order))
      .map((image) => ({
        id: image.id,
        url: imageUrl(String(image.storage_path)),
        altText: image.alt_text,
        sortOrder: image.sort_order,
      })),
  }
}

const shippingRate = (rate: Row) => ({
  id: rate.id,
  governorate: rate.governorate,
  fee: Number(rate.fee),
  isEnabled: rate.is_enabled,
})

/** One home-page review screenshot. */
const publicReview = (review: Row) => ({
  id: review.id,
  url: storageUrl(REVIEW_BUCKET, String(review.storage_path)),
  altText: review.alt_text ?? '',
})

// ---------------------------------------------------------------------------
// Admin authentication
// ---------------------------------------------------------------------------

async function requireAdmin(req: Request) {
  const header = req.headers.get('Authorization') ?? ''
  const token = header.replace(/^Bearer\s+/i, '').trim()
  if (!token) throw new HttpError(401, 'انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى.')

  const { data, error } = await db.auth.getUser(token)
  if (error || !data.user) throw new HttpError(401, 'انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى.')

  const { data: admin, error: adminError } = await db
    .from('admins')
    .select('user_id')
    .eq('user_id', data.user.id)
    .maybeSingle()

  if (adminError) internal('admin lookup', adminError)
  if (!admin) throw new HttpError(403, 'هذا الحساب غير مصرح له بالدخول إلى لوحة التحكم.')

  return data.user
}

// ---------------------------------------------------------------------------
// Public storefront
// ---------------------------------------------------------------------------

async function listProducts(
  activeOnly: boolean,
  category: ProductCategory | null = null,
): Promise<Row[]> {
  let query = db
    .from('products')
    .select('id,name,description,price,compare_at_price,category,is_active')
    .order('id', { ascending: true })
  if (activeOnly) query = query.eq('is_active', true)
  if (category) query = query.eq('category', category)

  const { data, error } = await query
  return requireRows('products', data, error)
}

async function catalogueParts() {
  const [variants, images] = await Promise.all([
    db.from('product_variants').select('id,product_id,name,is_active,sort_order').order('sort_order'),
    db.from('product_images').select('id,product_id,storage_path,alt_text,sort_order').order('sort_order'),
  ])
  return {
    variants: requireRows('variants', variants.data, variants.error),
    images: requireRows('images', images.data, images.error),
  }
}

async function storefrontProducts(category: ProductCategory | null = null) {
  const [products, parts] = await Promise.all([listProducts(true, category), catalogueParts()])
  return products.map((product) => publicProduct(product, parts.variants, parts.images))
}

async function storefrontProduct(id: number) {
  const { data: product, error } = await db
    .from('products')
    .select('id,name,description,price,compare_at_price,category,is_active')
    .eq('id', id)
    .eq('is_active', true)
    .maybeSingle()

  if (error) internal('product', error)
  if (!product) throw new HttpError(404, 'المنتج غير متوفر.')

  const { data: variants, error: variantError } = await db
    .from('product_variants')
    .select('id,product_id,name,is_active,sort_order')
    .eq('product_id', id)
    .eq('is_active', true)
    .order('sort_order')

  const { data: images, error: imageError } = await db
    .from('product_images')
    .select('id,product_id,storage_path,alt_text,sort_order')
    .eq('product_id', id)
    .order('sort_order')

  return publicProduct(
    product,
    requireRows('variants', variants, variantError),
    requireRows('images', images, imageError),
  )
}

/**
 * A lead from an order form that was filled in but not submitted.
 *
 * The customer may close the page at any point, so only the phone is required;
 * everything else is optional. One `checkoutId` per form means repeated saves
 * update the same row, and a submitted order converts it instead of duplicating it.
 */
async function saveLead(req: Request): Promise<Result> {
  const payload = await bodyJson(req)

  const checkoutId = text(payload.checkoutId)
  if (!UUID_PATTERN.test(checkoutId)) {
    throw new HttpError(400, 'طلب غير صالح.', { checkoutId: 'معرّف النموذج غير صالح.' })
  }

  const productId = int(payload.productId)
  if (productId === null || productId < 1) {
    throw new HttpError(400, 'يرجى اختيار المنتج.', { productId: 'يرجى اختيار المنتج.' })
  }

  const phone = normalizeEgyptianPhone(text(payload.customerPhone))
  if (!phone) {
    throw new HttpError(400, 'رقم الهاتف غير صالح.', {
      customerPhone: 'أدخل رقم هاتف مصري صحيح، مثل 01012345678 أو +201012345678.',
    })
  }

  const rawItems = Array.isArray(payload.items) ? payload.items : []
  const items: { variantId: number | null; quantity: number }[] = []

  if (rawItems.length > 20) {
    throw new HttpError(400, 'عدد الألوان أكبر من المسموح.')
  }

  for (const entry of rawItems) {
    const item = (entry ?? {}) as Row

    const quantity = int(item.quantity)
    if (quantity === null || quantity < 1 || quantity > 999) {
      throw new HttpError(400, 'الكمية يجب أن تكون بين 1 و999.')
    }

    let variantId: number | null = null
    if (item.variantId !== null && item.variantId !== undefined) {
      variantId = int(item.variantId)
      if (variantId === null || variantId < 1) {
        throw new HttpError(400, 'الخيار غير صالح.')
      }
    }

    items.push({ variantId, quantity })
  }

  const { error } = await db.rpc('save_checkout_lead', {
    p_checkout_id: checkoutId,
    p_customer_phone: phone,
    p_customer_name: text(payload.customerName),
    p_product_id: productId,
    p_items: items,
    p_governorate: text(payload.governorate),
    p_city: text(payload.city),
    p_delivery_address: text(payload.deliveryAddress),
    p_source: orderSource(payload.source),
  })

  if (error) {
    const messages: Record<string, string> = {
      invalid_phone: 'رقم الهاتف غير صالح.',
      invalid_items: 'بيانات الألوان غير صالحة.',
      product_unavailable: 'هذا المنتج غير متوفر حاليًا.',
    }
    const key = Object.keys(messages).find((code) => String(error.message).includes(code))
    if (key) throw new HttpError(422, messages[key])
    internal('save_checkout_lead', error)
  }

  return { status: 204 }
}

async function placeOrder(req: Request): Promise<Result> {
  let payload: Row
  try {
    payload = await req.json()
  } catch {
    throw new HttpError(400, 'طلب غير صالح.')
  }

  const fields: Record<string, string> = {}

  const productId = int(payload.productId)
  if (productId === null || productId < 1) fields.productId = 'يرجى اختيار المنتج.'

  // A line per chosen colour: [{ variantId, quantity }]. The form sends only the
  // colours the customer actually wanted, so an empty list is a real error.
  const rawItems = Array.isArray(payload.items) ? payload.items : []
  const items: { variantId: number | null; quantity: number }[] = []
  let pieces = 0

  if (rawItems.length === 0) {
    fields.items = 'يرجى اختيار لون واحد على الأقل.'
  } else if (rawItems.length > 20) {
    fields.items = 'عدد الألوان أكبر من المسموح.'
  } else {
    for (const entry of rawItems) {
      const item = (entry ?? {}) as Row

      const quantity = int(item.quantity)
      if (quantity === null || quantity < 1 || quantity > 999) {
        fields.items = 'الكمية يجب أن تكون بين 1 و999.'
        break
      }

      let variantId: number | null = null
      if (item.variantId !== null && item.variantId !== undefined) {
        variantId = int(item.variantId)
        if (variantId === null || variantId < 1) {
          fields.items = 'الخيار غير صالح.'
          break
        }
      }

      pieces += quantity
      items.push({ variantId, quantity })
    }

    if (!fields.items && pieces > 9999) {
      fields.items = 'الكمية أكبر من المسموح.'
    }
  }

  const customerName = text(payload.customerName)
  assertLength(fields, 'customerName', customerName, 200, 'الاسم')

  const customerPhoneRaw = text(payload.customerPhone)
  const customerPhone = normalizeEgyptianPhone(customerPhoneRaw)
  if (!customerPhone) {
    fields.customerPhone = 'أدخل رقم هاتف مصري صحيح، مثل 01012345678 أو +201012345678.'
  }

  const altPhoneRaw = text(payload.customerPhoneAlt)
  const customerPhoneAlt = altPhoneRaw ? normalizeEgyptianPhone(altPhoneRaw) : null
  if (altPhoneRaw && !customerPhoneAlt) {
    fields.customerPhoneAlt = 'أدخل رقم هاتف مصري صحيح، مثل 01012345678 أو +201012345678.'
  }

  const governorate = text(payload.governorate)
  assertLength(fields, 'governorate', governorate, 100, 'المحافظة')

  const city = text(payload.city)
  assertLength(fields, 'city', city, 120, 'المدينة أو المركز')

  const deliveryAddress = text(payload.deliveryAddress)
  if (!deliveryAddress) {
    fields.deliveryAddress = 'يرجى إدخال العنوان بالتفصيل.'
  } else if (deliveryAddress.length > 1000) {
    fields.deliveryAddress = 'العنوان أطول من المسموح (1000 حرف).'
  }

  const notes = text(payload.notes)
  if (notes.length > 1000) fields.notes = 'الملاحظات أطول من المسموح (1000 حرف).'

  // Attribution only: never part of pricing or authorization.
  const source = orderSource(payload.source)

  if (Object.keys(fields).length > 0) {
    throw new HttpError(400, 'يرجى تصحيح الحقول المحددة.', fields)
  }

  const { data: reference, error } = await db.rpc('place_order', {
    p_product_id: productId,
    p_items: items,
    p_customer_name: customerName,
    p_customer_phone: customerPhone ?? customerPhoneRaw,
    p_customer_phone_alt: customerPhoneAlt,
    p_governorate: governorate,
    p_city: city,
    p_delivery_address: deliveryAddress,
    p_notes: notes || null,
    p_source: source,
  })

  if (error) {
    const messages: Record<string, string> = {
      empty_items: 'يرجى اختيار لون واحد على الأقل.',
      too_many_items: 'عدد الألوان أكبر من المسموح.',
      invalid_items: 'بيانات الألوان غير صالحة.',
      invalid_quantity: 'الكمية يجب أن تكون بين 1 و999.',
      product_unavailable: 'هذا المنتج غير متوفر حاليًا.',
      variant_unavailable: 'أحد الألوان المختارة غير متوفر حاليًا.',
      variant_required: 'يرجى اختيار اللون.',
      destination_unavailable: 'الشحن إلى هذه المحافظة غير متاح حاليًا.',
    }
    // Colours are one form field, so the UI shows these beside the colour list
    // instead of only as a banner above the submit button.
    const ITEM_ERRORS = [
      'empty_items',
      'too_many_items',
      'invalid_items',
      'variant_required',
      'variant_unavailable',
    ]

    const key = Object.keys(messages).find((code) => String(error.message).includes(code))
    if (key) {
      const fields = ITEM_ERRORS.includes(key) ? { items: messages[key] } : undefined
      throw new HttpError(422, messages[key], fields)
    }
    internal('place_order', error)
  }

  // The form may already have saved a lead before the customer pressed submit.
  // It is no longer abandoned; a failure here must never fail the order.
  const checkoutId = text(payload.checkoutId)
  if (UUID_PATTERN.test(checkoutId)) {
    const { error: leadError } = await db
      .from('checkout_leads')
      .update({ status: 'CONVERTED' })
      .eq('checkout_id', checkoutId)
      .eq('status', 'OPEN')
    if (leadError) console.error('[api] lead conversion failed', leadError)
  }

  // The order is stored now, so nothing below may change the response. The
  // notice carries only the customer name, governorate and total: the phone,
  // address and order lines stay in the dashboard.
  const orderReference = text(reference)
  if (orderReference) {
    const { data: savedOrder, error: savedOrderError } = await db
      .from('orders')
      .select('customer_name,total,governorate')
      .eq('order_reference', orderReference)
      .single()

    if (savedOrderError || !savedOrder) {
      console.error('[api] new-order push lookup failed', savedOrderError)
    } else {
      notifyNewOrder({
        customerName: savedOrder.customer_name,
        governorate: savedOrder.governorate,
        total: Number(savedOrder.total),
      })
    }
  }

  return { status: 201, body: { orderReference: reference } }
}

// ---------------------------------------------------------------------------
// Admin: orders
// ---------------------------------------------------------------------------

async function listOrders(): Promise<Row[]> {
  const { data, error } = await db
    .from('orders')
    .select('id,order_reference,source,customer_name,customer_phone,governorate,total,status,created_at')
    .order('created_at', { ascending: false })

  const orders = requireRows('orders', data, error)

  // The seller packs by colour, so the list names what was ordered. One extra
  // query for the whole page keeps this independent of how many orders exist.
  const summary = new Map<number, string[]>()

  if (orders.length > 0) {
    const { data: items, error: itemsError } = await db
      .from('order_items')
      .select('order_id,product_name,variant_name,quantity')
      .in(
        'order_id',
        orders.map((order) => order.id),
      )
      .order('id')

    for (const item of requireRows('order items', items, itemsError)) {
      const line = `${item.variant_name ?? item.product_name} × ${item.quantity}`
      const lines = summary.get(item.order_id) ?? []
      lines.push(line)
      summary.set(item.order_id, lines)
    }
  }

  return orders.map((order) => ({
    id: order.id,
    orderReference: order.order_reference,
    source: order.source ?? null,
    customerName: order.customer_name,
    customerPhone: order.customer_phone,
    governorate: order.governorate,
    total: Number(order.total),
    status: order.status,
    createdAt: order.created_at,
    itemsSummary: (summary.get(order.id) ?? []).join('، '),
  }))
}

async function getOrder(id: number) {
  const { data: orderRow, error } = await db
    .from('orders')
    .select(
      'id,order_reference,source,customer_name,customer_phone,customer_phone_alt,governorate,city,' +
        'delivery_address,notes,subtotal,shipping_fee,total,status,created_at',
    )
    .eq('id', id)
    .maybeSingle()

  if (error) internal('order', error)
  if (!orderRow) throw new HttpError(404, 'الطلب غير موجود.')
  const order = orderRow as unknown as Row

  const { data: items, error: itemsError } = await db
    .from('order_items')
    .select('product_name,variant_name,unit_price,quantity,line_total')
    .eq('order_id', id)

  return {
    id: order.id,
    orderReference: order.order_reference,
    source: order.source ?? null,
    customerName: order.customer_name,
    customerPhone: order.customer_phone,
    customerPhoneAlt: order.customer_phone_alt,
    governorate: order.governorate,
    city: order.city,
    deliveryAddress: order.delivery_address,
    notes: order.notes,
    subtotal: Number(order.subtotal),
    shippingFee: Number(order.shipping_fee),
    total: Number(order.total),
    status: order.status,
    createdAt: order.created_at,
    items: requireRows('order items', items, itemsError).map((item) => ({
      productName: item.product_name,
      variantName: item.variant_name,
      unitPrice: Number(item.unit_price),
      quantity: item.quantity,
      lineTotal: Number(item.line_total),
    })),
  }
}

async function updateOrderStatus(id: number, body: Row): Promise<Result> {
  const status = text(body.status)
  if (!ORDER_STATUSES.includes(status)) {
    throw new HttpError(400, 'حالة الطلب غير صالحة.')
  }

  const { data, error } = await db
    .from('orders')
    .update({ status })
    .eq('id', id)
    .select('id')

  if (error) internal('update order status', error)
  if (!data || data.length === 0) throw new HttpError(404, 'الطلب غير موجود.')
  return { status: 204 }
}

async function deleteOrder(id: number): Promise<Result> {
  const { data, error } = await db
    .from('orders')
    .delete()
    .eq('id', id)
    .select('id')

  if (error) internal('delete order', error)
  if (!data || data.length === 0) throw new HttpError(404, 'الطلب غير موجود.')
  return { status: 204 }
}

// ---------------------------------------------------------------------------
// Admin: abandoned-checkout leads (incomplete forms listed with orders)
// ---------------------------------------------------------------------------

const LEAD_SELECT =
  'id,customer_phone,customer_name,product_name,items,governorate,city,delivery_address,source,tag,created_at,updated_at'

function leadItems(items: unknown): Row[] {
  return Array.isArray(items) ? (items as Row[]) : []
}

function leadSummary(items: unknown): string {
  return leadItems(items)
    .map((entry) => {
      const line = (entry ?? {}) as Row
      // A product without colours has no variant name; the product name
      // is already shown beside this summary.
      return line.variant_name
        ? `${line.variant_name} × ${line.quantity}`
        : `${line.quantity} قطعة`
    })
    .join('، ')
}

function leadSummaryRow(lead: Row) {
  return {
    id: lead.id,
    customerPhone: lead.customer_phone,
    customerName: lead.customer_name,
    productName: lead.product_name,
    itemsSummary: leadSummary(lead.items),
    governorate: lead.governorate ?? '',
    city: lead.city ?? '',
    deliveryAddress: lead.delivery_address ?? '',
    source: lead.source ?? null,
    tag: lead.tag,
    createdAt: lead.created_at,
    updatedAt: lead.updated_at,
  }
}

async function listLeads(): Promise<Row[]> {
  const { data, error } = await db
    .from('checkout_leads')
    .select(LEAD_SELECT)
    .eq('status', 'OPEN')
    .order('created_at', { ascending: false })

  return requireRows('checkout leads', data, error).map(leadSummaryRow)
}

async function getLead(id: number) {
  const { data, error } = await db
    .from('checkout_leads')
    .select(LEAD_SELECT)
    .eq('id', id)
    .eq('status', 'OPEN')
    .maybeSingle()

  if (error) internal('checkout lead', error)
  if (!data) throw new HttpError(404, 'الطلب غير المكتمل غير موجود.')

  return {
    ...leadSummaryRow(data),
    items: leadItems(data.items).map((entry) => {
      const line = (entry ?? {}) as Row
      return {
        variantName: line.variant_name ?? null,
        quantity: Number(line.quantity) || 0,
      }
    }),
  }
}

/** Moves an incomplete form between «غير مكتمل» and «مكتمل». */
async function updateLeadTag(id: number, body: Row): Promise<Result> {
  const tag = text(body.tag)
  if (!LEAD_TAGS.includes(tag)) {
    throw new HttpError(400, 'وسم الطلب غير صالح.')
  }

  const { data, error } = await db
    .from('checkout_leads')
    .update({ tag })
    .eq('id', id)
    .eq('status', 'OPEN')
    .select('id')

  if (error) internal('update lead tag', error)
  if (!data || data.length === 0) throw new HttpError(404, 'الطلب غير المكتمل غير موجود.')
  return { status: 204 }
}

/**
 * Deletes a lead from the orders list. It is marked DISMISSED instead of being
 * removed so a late save from the still-open form cannot bring it back.
 */
async function deleteLead(id: number): Promise<Result> {
  const { data, error } = await db
    .from('checkout_leads')
    .update({ status: 'DISMISSED' })
    .eq('id', id)
    .eq('status', 'OPEN')
    .select('id')

  if (error) internal('delete lead', error)
  if (!data || data.length === 0) throw new HttpError(404, 'الطلب غير المكتمل غير موجود.')
  return { status: 204 }
}

// ---------------------------------------------------------------------------
// Admin: web-push notifications for new orders
// ---------------------------------------------------------------------------

/**
 * VAPID keys are generated once and stored as Edge Function secrets. They are
 * imported lazily so a missing or broken secret only disables notifications and
 * never blocks the storefront or the order itself.
 */
const DEFAULT_VAPID_SUBJECT = 'mailto:admin@dibaj.trade'

let applicationServer: Promise<webpush.ApplicationServer> | null = null

function pushServer(): Promise<webpush.ApplicationServer> {
  // Read the secrets at call time rather than module load, so a newly set
  // secret does not depend on an isolate that booted before it existed. The
  // values are never logged.
  const vapidKeysJson = Deno.env.get('VAPID_KEYS') ?? ''
  const subject = Deno.env.get('VAPID_SUBJECT') || DEFAULT_VAPID_SUBJECT

  if (!vapidKeysJson) {
    return Promise.reject(new Error('VAPID_KEYS is not configured'))
  }

  if (!applicationServer) {
    applicationServer = (async () => {
      const vapidKeys = await webpush.importVapidKeys(JSON.parse(vapidKeysJson), {
        extractable: false,
      })
      return await webpush.ApplicationServer.new({
        contactInformation: subject,
        vapidKeys,
      })
    })()

    // A failed import must not be cached forever; the next order retries it.
    applicationServer.catch(() => {
      applicationServer = null
    })
  }

  return applicationServer
}

/** Base64url without padding, the format browsers expect for the public key. */
function base64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** The application-server public key the browser needs in order to subscribe. */
async function pushPublicKey(): Promise<Result> {
  let server: webpush.ApplicationServer
  try {
    server = await pushServer()
  } catch (error) {
    // Most likely VAPID_KEYS / VAPID_SUBJECT is missing or malformed. Log the
    // real reason server-side; the dashboard gets a clear setup message.
    console.error('[api] push configuration invalid', error)
    throw new HttpError(503, 'الإشعارات غير مهيأة على الخادم بعد.')
  }
  return { body: { publicKey: base64Url(await server.getVapidPublicKeyRaw()) } }
}

/** Validates one browser subscription before it is stored. */
function parsePushSubscription(body: Row): webpush.PushSubscription {
  const endpoint = text(body.endpoint)
  const keys = (body.keys ?? {}) as Row
  const p256dh = text(keys.p256dh)
  const auth = text(keys.auth)

  if (
    !/^https:\/\/\S+$/.test(endpoint) ||
    endpoint.length > 1000 ||
    !/^[A-Za-z0-9_-]{20,200}$/.test(p256dh) ||
    !/^[A-Za-z0-9_-]{10,100}$/.test(auth)
  ) {
    throw new HttpError(400, 'بيانات الإشعارات غير صالحة.')
  }

  return { endpoint, keys: { p256dh, auth } }
}

/**
 * Stores (or refreshes) the current browser's subscription for this admin.
 * `endpoint` is unique, so signing in on a browser that already had a
 * subscription moves it to the new admin instead of duplicating it.
 */
async function savePushSubscription(userId: string, body: Row): Promise<Result> {
  const subscription = parsePushSubscription(body)
  const { error } = await db.from('push_subscriptions').upsert(
    {
      user_id: userId,
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
    },
    { onConflict: 'endpoint' },
  )
  if (error) internal('save push subscription', error)
  return { status: 204 }
}

/** Removes this admin's subscription for the current browser. */
async function deletePushSubscription(userId: string, body: Row): Promise<Result> {
  const endpoint = text(body.endpoint)
  if (!endpoint) throw new HttpError(400, 'بيانات الإشعارات غير صالحة.')

  const { error } = await db
    .from('push_subscriptions')
    .delete()
    .eq('user_id', userId)
    .eq('endpoint', endpoint)
  if (error) internal('delete push subscription', error)
  return { status: 204 }
}

interface NewOrderNotice {
  customerName: string
  governorate: string
  total: number
}

/**
 * Sends the minimal new-order notice (customer name, governorate, total) to
 * every admin's subscribed browser. The phone number and address stay private.
 */
async function deliverNewOrderPush(order: NewOrderNotice): Promise<void> {
  const { data, error } = await db
    .from('push_subscriptions')
    .select('id,endpoint,p256dh,auth')
  if (error) throw error

  const subscriptions = data ?? []
  if (subscriptions.length === 0) return

  const server = await pushServer()
  const message = JSON.stringify({
    title: 'طلب جديد',
    body: `${order.customerName} · ${order.governorate} · ${Math.round(order.total)} ج.م.`,
    url: '/admin/orders',
    tag: 'new-order',
  })

  const gone: number[] = []

  await Promise.all(
    subscriptions.map(async (row) => {
      const subscriber = server.subscribe({
        endpoint: row.endpoint,
        keys: { p256dh: row.p256dh, auth: row.auth },
      })

      try {
        // One hour is long enough to reach a phone that was briefly offline.
        await subscriber.pushTextMessage(message, { ttl: 60 * 60 })
      } catch (cause) {
        if (cause instanceof webpush.PushMessageError && cause.isGone()) {
          gone.push(row.id)
        } else {
          console.error('[api] push delivery failed', cause)
        }
      }
    }),
  )

  // Expired subscriptions would fail on every later order; drop them now.
  if (gone.length > 0) {
    const { error: cleanupError } = await db
      .from('push_subscriptions')
      .delete()
      .in('id', gone)
    if (cleanupError) console.error('[api] push cleanup failed', cleanupError)
  }
}

/**
 * Fire-and-forget after the order is already stored. `EdgeRuntime.waitUntil`
 * keeps the function alive for the send; without it the request may end first.
 * A notification failure is logged and never fails the customer's order.
 */
function notifyNewOrder(order: NewOrderNotice): void {
  const task = deliverNewOrderPush(order).catch((cause) => {
    console.error('[api] new-order push skipped', cause)
  })

  const runtime = (globalThis as {
    EdgeRuntime?: { waitUntil?: (promise: Promise<unknown>) => void }
  }).EdgeRuntime

  if (runtime?.waitUntil) runtime.waitUntil(task)
}

// ---------------------------------------------------------------------------
// Admin: products, variants and photos
// ---------------------------------------------------------------------------

async function adminProducts(): Promise<Row[]> {
  const [products, parts] = await Promise.all([listProducts(false), catalogueParts()])
  return products.map((product) => adminProduct(product, parts.variants, parts.images))
}

function productPayload(body: Row) {
  const fields: Record<string, string> = {}
  const name = text(body.name)
  const description = text(body.description)
  const price = num(body.price)
  const category = text(body.category)

  // Optional: the crossed-out «بدل» price. Absent, null or '' all mean "no offer".
  const hasCompareAt = body.compareAtPrice !== null && body.compareAtPrice !== undefined && body.compareAtPrice !== ''
  const compareAtPrice = hasCompareAt ? num(body.compareAtPrice) : null

  assertLength(fields, 'name', name, 200, 'اسم المنتج')
  if (price === null || price < 0) fields.price = 'السعر غير صالح.'
  if (!isProductCategory(category)) {
    fields.category = 'يرجى اختيار القسم.'
  }
  if (hasCompareAt && (compareAtPrice === null || compareAtPrice < 0)) {
    fields.compareAtPrice = 'السعر قبل الخصم غير صالح.'
  } else if (compareAtPrice !== null && price !== null && compareAtPrice <= price) {
    fields.compareAtPrice = 'السعر قبل الخصم يجب أن يكون أعلى من السعر الحالي.'
  }
  if (description.length > 5000) fields.description = 'الوصف أطول من المسموح (5000 حرف).'

  if (Object.keys(fields).length > 0) {
    throw new HttpError(400, 'يرجى تصحيح الحقول المحددة.', fields)
  }

  return {
    name,
    description: description || null,
    price,
    compare_at_price: compareAtPrice,
    category: category as ProductCategory,
    is_active: bool(body.isActive, true),
  }
}

async function productWithRelations(id: number) {
  const { data: product, error } = await db
    .from('products')
    .select('id,name,description,price,compare_at_price,category,is_active')
    .eq('id', id)
    .maybeSingle()

  if (error) internal('product', error)
  if (!product) throw new HttpError(404, 'المنتج غير موجود.')

  const parts = await catalogueParts()
  return adminProduct(product, parts.variants, parts.images)
}

async function createProduct(body: Row) {
  const payload = productPayload(body)
  const { data, error } = await db.from('products').insert(payload).select('id').single()
  if (error) internal('create product', error)
  return { status: 201, body: await productWithRelations(data.id) }
}

async function updateProduct(id: number, body: Row) {
  const payload = productPayload(body)
  const { data, error } = await db.from('products').update(payload).eq('id', id).select('id')
  if (error) internal('update product', error)
  if (!data || data.length === 0) throw new HttpError(404, 'المنتج غير موجود.')
  return { body: await productWithRelations(id) }
}

async function setProductActive(id: number, body: Row): Promise<Result> {
  if (typeof body.active !== 'boolean') {
    throw new HttpError(400, 'قيمة غير صالحة.')
  }
  const { data, error } = await db
    .from('products')
    .update({ is_active: body.active })
    .eq('id', id)
    .select('id')

  if (error) internal('set product active', error)
  if (!data || data.length === 0) throw new HttpError(404, 'المنتج غير موجود.')
  return { status: 204 }
}

async function deleteProduct(id: number): Promise<Result> {
  // Read the photo paths before the row disappears: product_images cascades with
  // the product, so once it is deleted there is no way to find the objects.
  const { data: images, error: imagesError } = await db
    .from('product_images')
    .select('storage_path')
    .eq('product_id', id)

  if (imagesError) internal('product image lookup', imagesError)

  const { data, error } = await db.from('products').delete().eq('id', id).select('id')
  if (error) internal('delete product', error)
  if (!data || data.length === 0) throw new HttpError(404, 'المنتج غير موجود.')

  // The catalogue row is already gone; a storage failure only leaves unused files,
  // whereas removing the files first could leave a product showing broken images.
  if (images && images.length > 0) {
    const { error: storageError } = await db.storage
      .from(BUCKET)
      .remove(images.map((image) => image.storage_path))
    if (storageError) {
      console.error('product image cleanup failed:', storageError.message)
    }
  }

  return { status: 204 }
}

function variantPayload(body: Row) {
  const name = text(body.name)
  if (!name) throw new HttpError(400, 'اسم الخيار مطلوب.', { name: 'يرجى إدخال اسم الخيار.' })
  if (name.length > 100) {
    throw new HttpError(400, 'اسم الخيار أطول من المسموح.', { name: 'اسم الخيار أطول من المسموح.' })
  }
  const sortOrder = int(body.sortOrder) ?? 0
  return { name, is_active: bool(body.isActive, true), sort_order: sortOrder }
}

async function addVariant(productId: number, body: Row) {
  const payload = variantPayload(body)
  const { error } = await db.from('product_variants').insert({ ...payload, product_id: productId })
  if (error) {
    if (String(error.code) === '23505') throw new HttpError(409, 'هذا الخيار مسجل بالفعل.')
    if (String(error.code) === '23503') throw new HttpError(404, 'المنتج غير موجود.')
    internal('add variant', error)
  }
  return { status: 201 }
}

async function updateVariant(productId: number, variantId: number, body: Row): Promise<Result> {
  const payload = variantPayload(body)
  const { data, error } = await db
    .from('product_variants')
    .update(payload)
    .eq('id', variantId)
    .eq('product_id', productId)
    .select('id')

  if (error) {
    if (String(error.code) === '23505') throw new HttpError(409, 'هذا الخيار مسجل بالفعل.')
    internal('update variant', error)
  }
  if (!data || data.length === 0) throw new HttpError(404, 'الخيار غير موجود.')
  return { status: 204 }
}

async function deleteVariant(productId: number, variantId: number): Promise<Result> {
  const { error } = await db
    .from('product_variants')
    .delete()
    .eq('id', variantId)
    .eq('product_id', productId)

  if (error) internal('delete variant', error)
  return { status: 204 }
}

function safeFileName(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+/, '')
  return (cleaned || 'image').slice(-80)
}

async function addImage(productId: number, req: Request) {
  const form = await req.formData().catch(() => null)
  if (!form) throw new HttpError(400, 'طلب غير صالح.')

  const file = form.get('file')
  if (!(file instanceof File) || file.size === 0) {
    throw new HttpError(400, 'يرجى اختيار صورة.')
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new HttpError(400, 'حجم الصورة يجب ألا يتجاوز 5 ميجابايت.')
  }
  if (!IMAGE_TYPES.includes(file.type)) {
    throw new HttpError(400, 'صيغة الصورة غير مدعومة. استخدم JPEG أو PNG أو WebP أو GIF.')
  }

  const { data: product, error: productError } = await db
    .from('products')
    .select('id')
    .eq('id', productId)
    .maybeSingle()
  if (productError) internal('product lookup', productError)
  if (!product) throw new HttpError(404, 'المنتج غير موجود.')

  const path = `${productId}/${crypto.randomUUID()}-${safeFileName(file.name)}`
  const { error: uploadError } = await db.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false })
  if (uploadError) internal('image upload', uploadError)

  const altText = text(form.get('altText'))
  const sortOrder = int(form.get('sortOrder')) ?? 0

  const { error: insertError } = await db.from('product_images').insert({
    product_id: productId,
    storage_path: path,
    alt_text: altText || null,
    sort_order: sortOrder,
  })

  if (insertError) {
    // Do not leave an orphaned object behind if the row could not be written.
    await db.storage.from(BUCKET).remove([path])
    internal('image row', insertError)
  }

  return { status: 201 }
}

async function deleteImage(productId: number, imageId: number): Promise<Result> {
  const { data: image, error } = await db
    .from('product_images')
    .select('id,storage_path')
    .eq('id', imageId)
    .eq('product_id', productId)
    .maybeSingle()

  if (error) internal('image lookup', error)
  if (!image) return { status: 204 }

  await db.storage.from(BUCKET).remove([image.storage_path])

  const { error: deleteError } = await db
    .from('product_images')
    .delete()
    .eq('id', imageId)
    .eq('product_id', productId)
  if (deleteError) internal('image delete', deleteError)

  return { status: 204 }
}

// ---------------------------------------------------------------------------
// Home-page reviews
// ---------------------------------------------------------------------------

async function listReviews(): Promise<Row[]> {
  const { data, error } = await db
    .from('reviews')
    .select('id,storage_path,alt_text')
    .order('created_at')
    .order('id')

  return requireRows('reviews', data, error).map(publicReview)
}

async function addReview(req: Request) {
  const form = await req.formData().catch(() => null)
  if (!form) throw new HttpError(400, 'طلب غير صالح.')

  const file = form.get('file')
  if (!(file instanceof File) || file.size === 0) {
    throw new HttpError(400, 'يرجى اختيار صورة.')
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new HttpError(400, 'حجم الصورة يجب ألا يتجاوز 5 ميجابايت.')
  }
  if (!IMAGE_TYPES.includes(file.type)) {
    throw new HttpError(400, 'صيغة الصورة غير مدعومة. استخدم JPEG أو PNG أو WebP أو GIF.')
  }

  const path = `reviews/${crypto.randomUUID()}-${safeFileName(file.name)}`
  const { error: uploadError } = await db.storage
    .from(REVIEW_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false })
  if (uploadError) internal('review image upload', uploadError)

  const altText = (text(form.get('altText')) || 'صورة من رسالة العميلة').slice(0, 255)
  const { error: insertError } = await db.from('reviews').insert({
    storage_path: path,
    alt_text: altText,
  })

  if (insertError) {
    // Do not leave an orphaned object behind if the row could not be written.
    await db.storage.from(REVIEW_BUCKET).remove([path])
    internal('review row', insertError)
  }

  return { status: 201 }
}

async function deleteReview(id: number): Promise<Result> {
  const { data: review, error } = await db
    .from('reviews')
    .select('id,storage_path')
    .eq('id', id)
    .maybeSingle()

  if (error) internal('review lookup', error)
  if (!review) return { status: 204 }

  await db.storage.from(REVIEW_BUCKET).remove([String(review.storage_path)])

  const { error: deleteError } = await db.from('reviews').delete().eq('id', id)
  if (deleteError) internal('review delete', deleteError)

  return { status: 204 }
}

// ---------------------------------------------------------------------------
// Admin: shipping and settings
// ---------------------------------------------------------------------------

async function listShippingRates(all: boolean): Promise<Row[]> {
  let query = db.from('shipping_rates').select('id,governorate,fee,is_enabled').order('governorate')
  if (!all) query = query.eq('is_enabled', true)

  const { data, error } = await query
  return requireRows('shipping rates', data, error).map(shippingRate)
}

async function updateShippingRate(id: number, body: Row): Promise<Result> {
  const fee = num(body.fee)
  if (fee === null || fee < 0) {
    throw new HttpError(400, 'قيمة الشحن غير صالحة.', { fee: 'قيمة الشحن غير صالحة.' })
  }

  const { data, error } = await db
    .from('shipping_rates')
    .update({ fee, is_enabled: bool(body.isEnabled, true) })
    .eq('id', id)
    .select('id')

  if (error) internal('update shipping rate', error)
  if (!data || data.length === 0) throw new HttpError(404, 'المحافظة غير موجودة.')
  return { status: 204 }
}

async function publicCities(governorate: string): Promise<Row[]> {
  if (!governorate) return []
  const { data, error } = await db
    .from('cities')
    .select('id,name,sort_order')
    .eq('governorate', governorate)
    .eq('is_enabled', true)
    .order('sort_order')
    .order('name')

  return requireRows('cities', data, error).map((city) => ({ id: city.id, name: city.name }))
}

async function freeShippingThreshold(): Promise<number> {
  const { data, error } = await db
    .from('store_settings')
    .select('free_shipping_min_items')
    .eq('id', 1)
    .maybeSingle()
  if (error) internal('store settings', error)
  return Number(data?.free_shipping_min_items ?? 0)
}

async function updateFreeShippingThreshold(body: Row): Promise<Result> {
  const minItems = int(body.minItems)
  if (minItems === null || minItems < 0) {
    throw new HttpError(400, 'قيمة غير صالحة.', { minItems: 'قيمة غير صالحة.' })
  }

  const { error } = await db
    .from('store_settings')
    .update({ free_shipping_min_items: minItems })
    .eq('id', 1)
  if (error) internal('update store settings', error)
  return { status: 204 }
}

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------

async function route(req: Request, url: URL, path: string): Promise<Result> {
  const parts = path.split('/').filter(Boolean)
  const method = req.method
  const query = (key: string) => url.searchParams.get(key)?.trim() ?? ''

  if (parts[0] === 'admin') {
    const user = await requireAdmin(req)
    const section = parts[1]

    if (section === 'me' && method === 'GET') {
      return { body: { email: user.email ?? '' } }
    }

    if (section === 'orders') {
      if (!parts[2] && method === 'GET') return { body: await listOrders() }
      const id = pathId(parts[2])
      if (!parts[3] && method === 'GET') return { body: await getOrder(id) }
      if (parts[3] === 'status' && method === 'PUT') {
        return updateOrderStatus(id, await bodyJson(req))
      }
      if (!parts[3] && method === 'DELETE') return deleteOrder(id)
    }

    if (section === 'leads') {
      if (!parts[2] && method === 'GET') return { body: await listLeads() }

      const leadId = pathId(parts[2])
      if (!parts[3] && method === 'GET') return { body: await getLead(leadId) }
      if (parts[3] === 'tag' && method === 'PUT') {
        return updateLeadTag(leadId, await bodyJson(req))
      }
      if (!parts[3] && method === 'DELETE') return deleteLead(leadId)
    }

    if (section === 'push') {
      if (parts[2] === 'public-key' && method === 'GET') return pushPublicKey()
      if (parts[2] === 'subscribe' && method === 'POST') {
        return savePushSubscription(user.id, await bodyJson(req))
      }
      if (parts[2] === 'subscribe' && method === 'DELETE') {
        return deletePushSubscription(user.id, await bodyJson(req))
      }
    }

    if (section === 'products') {
      if (!parts[2] && method === 'GET') return { body: await adminProducts() }
      if (!parts[2] && method === 'POST') return createProduct(await bodyJson(req))

      const productId = pathId(parts[2])

      if (!parts[3] && method === 'PUT') return updateProduct(productId, await bodyJson(req))
      if (!parts[3] && method === 'DELETE') return deleteProduct(productId)
      if (parts[3] === 'active' && method === 'PATCH') {
        return setProductActive(productId, await bodyJson(req))
      }
      if (parts[3] === 'variants') {
        if (!parts[4] && method === 'POST') return addVariant(productId, await bodyJson(req))
        const variantId = pathId(parts[4])
        if (method === 'PUT') return updateVariant(productId, variantId, await bodyJson(req))
        if (method === 'DELETE') return deleteVariant(productId, variantId)
      }
      if (parts[3] === 'images') {
        if (!parts[4] && method === 'POST') return addImage(productId, req)
        if (method === 'DELETE') return deleteImage(productId, pathId(parts[4]))
      }
    }

    if (section === 'reviews') {
      if (!parts[2] && method === 'GET') return { body: await listReviews() }
      if (!parts[2] && method === 'POST') return addReview(req)
      if (parts[2] && !parts[3] && method === 'DELETE') return deleteReview(pathId(parts[2]))
    }

    if (section === 'shipping-rates') {
      if (!parts[2] && method === 'GET') return { body: await listShippingRates(true) }
      if (parts[2] && method === 'PUT') {
        return updateShippingRate(pathId(parts[2]), await bodyJson(req))
      }
    }

    if (section === 'store-settings' && parts[2] === 'free-shipping-threshold' && method === 'PUT') {
      return updateFreeShippingThreshold(await bodyJson(req))
    }

    throw new HttpError(404, 'العنصر غير موجود.')
  }

  if (parts[0] === 'products') {
    if (!parts[1] && method === 'GET') {
      const requested = query('category')
      let category: ProductCategory | null = null
      if (requested) {
        if (!isProductCategory(requested)) {
          throw new HttpError(400, 'القسم غير صالح.')
        }
        category = requested
      }
      return { body: await storefrontProducts(category) }
    }
    if (parts[1] && method === 'GET') return { body: await storefrontProduct(pathId(parts[1])) }
  }

  if (parts[0] === 'shipping-rates' && method === 'GET') {
    return { body: await listShippingRates(false) }
  }

  if (parts[0] === 'reviews' && method === 'GET') {
    return { body: await listReviews() }
  }

  if (parts[0] === 'cities' && method === 'GET') {
    return { body: await publicCities(query('governorate')) }
  }

  if (parts[0] === 'store-settings' && parts[1] === 'free-shipping-threshold' && method === 'GET') {
    return { body: { minItems: await freeShippingThreshold() } }
  }

  if (parts[0] === 'orders' && method === 'POST') {
    return placeOrder(req)
  }

  // Best-effort lead from an order form the customer has not submitted.
  if (parts[0] === 'leads' && method === 'POST') {
    return saveLead(req)
  }

  throw new HttpError(404, 'العنصر غير موجود.')
}

async function bodyJson(req: Request): Promise<Row> {
  try {
    const parsed = await req.json()
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object')
    return parsed as Row
  } catch {
    throw new HttpError(400, 'طلب غير صالح.')
  }
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin')

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders(origin) })
  }

  // The platform exposes the function at /functions/v1/api; depending on how the
  // request is routed we see either that full path or just /api/<route>.
  const url = new URL(req.url)
  const path =
    url.pathname
      .replace(/^\/functions\/v1\/api/, '')
      .replace(/^\/api(?=\/|$)/, '') || '/'

  try {
    const { status = 200, body } = await route(req, url, path)
    if (body === undefined) {
      return new Response(null, { status, headers: corsHeaders(origin) })
    }
    return json(body, status, origin)
  } catch (error) {
    if (error instanceof HttpError) {
      return json(
        { error: error.message, ...(error.fields ? { fields: error.fields } : {}) },
        error.status,
        origin,
      )
    }
    console.error('[api] unhandled error', error)
    return json({ error: 'حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.' }, 500, origin)
  }
})
