# Scarf Store — Project Requirements

## 1. Project Overview

Build a custom-coded Arabic, mobile-first storefront for a small business selling scarves (شالات) in Egypt. Customers arrive through links such as a Facebook ad's **Order Now** link and land on a brand home page that introduces ديباج and offers two shopping sections, «حريمي» and «رجالي». Choosing a section opens its catalogue, where the customer selects one product with the colours and quantities they want, enters their delivery details, and submits one order. The seller manages products, shipping rates, orders, and home-page customer reviews through a private admin dashboard. There is no shopping cart: each category page lists its products and the inline order form.

This is a custom application, not a ready-made store-builder implementation.

## 2. Agreed Technology Stack

- **Frontend:** React + Vite.
- **Backend:** Supabase Edge Functions (Deno/TypeScript), exposing a REST API. All business logic lives here.
- **Database:** Supabase Postgres (PostgreSQL 17).
- **Authentication:** Supabase Auth, used only by the seller's admin account.
- **Product photos:** Supabase Storage.
- **Frontend hosting:** Cloudflare Workers static assets (`frontend/wrangler.jsonc`) is the current setup; Vercel remains supported. Build `npm run build`, output `dist`, with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` supplied as build environment variables. Both hosts need an SPA fallback for the real-path routes.
- **Backend, database, auth and storage hosting:** one Supabase project, with functions, migrations and configuration versioned in `supabase/` and applied with the Supabase CLI.
- **Repository layout:** Keep frontend and backend in separate directories in one repository.

Suggested initial layout:

```text
scarf-store/
├── frontend/          # React + Vite
├── supabase/          # Edge Functions, SQL migrations, CLI config
├── requirements.md
├── AGENTS.md
└── README.md
```

Plan terms and current pricing still need checking before launch: the Supabase Free plan pauses a project after a week without activity, which a live store cannot tolerate.

## 3. User Types

### Customer
- Browse the home page and the «حريمي» / «رجالي» category catalogues.
- Choose product options/variants where available.
- Choose one or more colours of a product and a quantity for each.
- Fill in their delivery/contact details in the order form.
- Submit the order.
- See an order confirmation after successful submission.

### Admin / Seller
- Sign in to a protected admin area.
- Create, edit, activate/deactivate, and manage products.
- Manage product images and options/variants where applicable.
- Set and update shipping fees by Egyptian governorate.
- View orders and update their statuses.
- Review the customer and order details needed to fulfill and manually submit a shipment to the shipping company's system.

There is one protected admin account in the initial version. Public admin registration is not required.

## 4. Storefront and Product Catalog

- The site is mobile-first: phone shoppers are the primary audience because most customers arrive from social-media ads. Layouts, controls, and interactions are designed and verified for common phone widths first; desktop is supported but secondary.
- The home page at `/` is a brand menu: a large logo followed by six stacked entries — «نبذة عن ديباج» (expands in place), «رجالي», «حريمي», «سياسة الاستلام والمعاينة» (expands in place), «الشحن» (expands in place), and «آراء العملاء» (opens `/reviews`). There is no marketing hero and no category image tile.
- The home page's category entries are text buttons; the header and footer do not link to the categories, which keeps the home page as the single place to choose one.
- `/women` and `/men` are separate catalogue pages. Each lists only the active products assigned to that section, shown with photos, name, price, description, available colours and an «اطلب الآن» button. Each category page repeats the policy and customer feedback below its products, unchanged by the home-page menu.
- Every product belongs to exactly one category, «حريمي» or «رجالي», stored on the product and chosen by the seller in the dashboard.
- Pressing «اطلب الآن» opens that product's order form directly underneath its card, so the customer fills in their details and orders without leaving the category page. An order still names exactly one product, but it may contain several of that product's colours, each with its own quantity, so a customer buying two colours pays one shipping fee.
- Once the customer enters a valid phone number, the form is saved as an incomplete order (a lead) even if they never press «إرسال الطلب», including when they close the page or leave the form. This does not depend on the link they arrived from. The lead keeps the phone, name, chosen colours, any delivery fields already filled, and the link source when present, and is updated rather than duplicated while the form stays open. It has no prices or totals, and is available from a «طلبات غير مكتملة» button beside «تحديث» inside «الطلبات», tagged «غير مكتمل»; the normal orders list stays clean.
- Only one order form is open at a time; opening another product's form closes the previous one. While a product's form is open, its «اطلب الآن» button is hidden and only the price remains.
- Routing uses real paths (`/women`, `/men`, `/reviews`, `/admin`). Static hosts must rewrite those paths to `index.html`; this is configured for both Cloudflare (`frontend/wrangler.jsonc`) and Vercel (`frontend/vercel.json`). Older hash links (`#/admin`, `#/products/<id>`) still resolve, with old product links falling through to the home page.
- Products may have options such as model, color, or size when relevant.
- A product can have multiple images if needed.
- Product information should include at least a name, description, price, category, and active/inactive availability; images and variants are supported where relevant.
- A product may also have an optional "before discount" price that the seller enters in the dashboard. When it is set and higher than the normal price, the storefront shows it crossed out after «بدل» next to the charged price, e.g. «750 بدل 850». Only the normal price is ever charged or snapshotted on an order, and the seller can leave the second price empty to show a single price.
- Only active/available products should be purchasable.
- Product content must be manageable through the admin dashboard; routine changes should not require editing source code.
- Known gap: the storefront's marketing copy (about, policy, detail cards, FAQ answers) currently lives in the frontend config file and needs a deploy to change. Per-product description, price, photos, colours and category are admin-managed. Moving the marketing copy into the dashboard is a follow-up, not a blocker.
- The category pages end with a «آراء العملاء» section showing the fixed seller-provided customer feedback (photos/screenshots). It is hidden entirely while the list is empty, and only real customer feedback may be added — an invented testimonial is a false claim.
- The home page links to a separate `/reviews` page that holds all home-page reviews. These are screenshots uploaded and deleted by the seller in the dashboard; until the first managed screenshot exists, the page falls back to the category-page screenshots so it is not blank. The two review areas are intentionally independent.

## 5. Order and Pricing

- An order is for a single product, optionally split across several of its colours. Each colour line carries a quantity of at least 1, and at least one colour must be chosen.
- The customer sets the quantity per colour before submitting; a colour set to zero is simply not ordered.
- Show each chosen colour with its quantity and line total, the items subtotal, the shipping fee once a governorate is selected, and the final total.
- The browser may display estimated totals, but the backend is the source of truth. On submit, the backend must reload the current product/variant price and shipping rate from the database and recalculate all amounts.
- Never trust totals, unit prices, shipping fees, or product names submitted by the browser.
- Validate that the quantity is a positive integer and that the product/variant is active and purchasable.

## 6. Order Form and Delivery

The inline order form collects the minimum information needed to contact the customer and deliver the order. Proposed fields:

- Customer full name
- Phone number, normalized to the 11-digit `01xxxxxxxxx` form. Common Egyptian formats (`+20…`, `0020…`, spaces/dashes, or a missing leading zero) are accepted and normalized before saving.
- Another optional phone number with the same validation.
- Egyptian governorate (select)
- City/center (select, مراكز ومدن)
- Detailed address (free text)
- Optional order notes

Delivery destination has three levels: governorate → city → detailed address. The governorate is chosen from the enabled shipping rates; the city comes from a seeded reference list that is independent of pricing, with a "غير ذلك" option that opens a free-text box so a customer whose city is missing can still order. The detailed address always stays free text.

### Cities list
- `cities` holds the selectable مراكز ومدن per governorate and is seeded with a starter list for all 27 governorates.
- It is deliberately not linked to `shipping_rates`: fees are a property of the governorate, and editing a city must never change a price.
- The public `GET /api/cities?governorate=...` returns only enabled cities of one governorate, fetched after the customer picks it.
- A city the seller has not added yet is not a blocker: "غير ذلك" stores the typed name on the order, which lets the seller spot missing entries.

The exact required fields and validation rules can be refined before implementation. Do not collect unnecessary sensitive data.

### Governorate shipping rates
- The seller manages shipping fees by governorate in the admin dashboard.
- The seller manually enters/updates fees based on the shipping company's rate information.
- The backend must select the shipping fee from the database and calculate the final total.
- The order must preserve a snapshot of the shipping fee and delivery destination as they were when the order was placed.

### Free-shipping promotion (giveaway)
- The seller can configure a free-shipping minimum quantity (for example, buying 3 items makes shipping free). A value of `0` disables the promotion.
- The promotion compares the total number of ordered pieces (the sum across all chosen colours) against the threshold.
- The backend applies the promotion when calculating the shipping fee; the browser value is never trusted.
- The applied shipping fee (including a zero fee) is snapshotted on the order.
- The threshold is stored in a seller-managed `store_settings` record and edited in the admin dashboard.

## 7. Order Processing

- Persist every accepted order and its item in PostgreSQL.
- Order statuses: `NEW` (جديد), `CONTACTING` (قيد الاتصال), `CONFIRMED` (مؤكد), `RECEIVED` (تم الاستلام), `REJECTED` (رفض بعد المعاينة), `NO_SHOW` (لم يقابل المندوب).
- The admin can view orders, inspect their details, and update status. The orders page opens filtered to «جديد» (`NEW`) by default; «الكل» shows every status.
- Store a snapshot of each ordered item's product name, selected variant/options, unit price, and quantity. Subsequent product edits or price changes must not alter historical orders.
- Store the order subtotal, shipping fee, and final total as order-time values.
- A link may carry a short source code in its query string (`?src=<code>`, for example `?src=my-ad`). Remember it for the visit and store it on the order as `source` so sales and commission can be split outside the application. It is a label only and must never affect prices, availability, or order visibility. The dashboard shows the tag and can filter orders by it.
- An order form is saved as a `checkout_leads` row once its phone number is valid, even if the customer does not submit. Repeated saves from the same form update that row by its browser-generated `checkout_id`. Incomplete forms are opened from a «طلبات غير مكتملة» button beside «تحديث» inside the orders page, not mixed into the normal orders list. Each has a seller tag that starts `INCOMPLETE` («غير مكتمل») and can be moved to `COMPLETED` («مكتمل») or back. There is no separate «طلبات غير مكتملة» dashboard tab. Submitting the matching order marks the lead `CONVERTED` (it leaves the list); deleting it marks it `DISMISSED`. Only `OPEN` leads appear in the incomplete list. A lead still has no prices, totals, or order status, and its `INCOMPLETE`/`COMPLETED` tag is separate from real order statuses.
- The admin needs enough information to manually copy shipment/customer details into the shipping provider's own system.
- No shipping-provider API integration is planned for the first version.
- Cancellation rules (including whether customers can cancel directly) are still to be decided. For the first version, admin status management is sufficient unless agreed otherwise.

## 8. Payments and Notifications

- No online payment gateway is currently planned.
- Cash on delivery is a likely option but must be confirmed before implementation.
- A messanger button or whatsApp button so users can contact if they need further information.
- The admin dashboard is the initial place to review incoming orders.
- Every admin can enable web-push notifications on each phone or browser from the orders page. A newly stored order sends every subscribed device a minimal notification — customer name, governorate, and total only, with no phone number, address, or order lines — and tapping it opens `/admin/orders`. A notification failure is logged and never fails the customer's order. The VAPID key pair is a backend secret and is never shipped to the browser.

## 9. Admin Dashboard and Authentication

The private dashboard should allow the seller to:

- Sign in securely.
- View orders and order details.
- Change order status.
- Review incomplete forms from the «طلبات غير مكتملة» button inside «الطلبات»: leads from forms that were started but not submitted open in their own list, tagged «غير مكتمل». Opening one shows the phone, name, product/colours, any delivery details filled so far, and the source, without prices or totals. The seller can switch its tag to «مكتمل» or back, or delete it from the list.
- Create, edit, activate/deactivate, and manage products and variants, including assigning each product to «حريمي» or «رجالي».
- Upload and delete the screenshots shown on the home page's `/reviews` page.
- Manage governorate shipping rates and destination availability.

City management is intentionally not part of the dashboard: the seeded `cities` list is used as-is and maintained through database migrations.

Security requirements:
- Protect every admin-only frontend route and, critically, every Edge Function behind admin authorization.
- Use Supabase Auth for the seller account. Every admin function verifies the caller's JWT and rejects anyone who is not the admin user; the browser only ever holds the public anon key.
- Enable Row Level Security on every table, so the anon key cannot read orders or write catalog data directly.
- Never store plaintext passwords; passwords are hashed by Supabase Auth and never handled by this application.
- Do not provide public admin registration.
- Keep secrets, database credentials, and signing keys in environment variables or the hosting provider's secret configuration, never committed to source control.
- Validate input on the backend and return safe error responses without exposing stack traces or secrets.
- Use HTTPS in production.

Decided: Supabase Auth issues the admin session as a JWT held by the Supabase client, which persists it in browser storage by design. The functions re-verify that JWT on every request, so hiding frontend routes remains a usability measure rather than the security boundary.

## 10. Suggested Data Model

The final schema should be designed before implementing persistence. Suggested entities/tables:

- `admin_users`
- `products` (including its storefront `category`: `men` or `women`)
- `product_variants` (only if product options need separate prices, SKUs, or availability)
- `product_images` (if multiple images per product are supported)
- `shipping_rates` (governorate, fee, enabled/available state)
- `cities` (governorate reference, city/center name, display order, visible state) — independent of `shipping_rates`
- `store_settings` (seller-managed settings such as the free-shipping minimum quantity)
- `reviews` (home-page review screenshots, stored in a public bucket; upload/delete only)
- `orders` (including the optional link `source` code)
- `order_items`
- `checkout_leads` (phone-first leads from unsubmitted forms, with a browser-generated `checkout_id`, an `OPEN`/`CONVERTED`/`DISMISSED` lifecycle status, and an `INCOMPLETE`/`COMPLETED` seller tag)
- `push_subscriptions` (one browser push endpoint per admin device, service-role only)

Potential relationships:
- A product can have many variants and images.
- An order has one or more order items: one row per ordered colour, each with its own quantity and line total.
- An order item references a product/variant where practical, but also stores immutable order-time snapshots of the name/options and unit price.
- An order stores the delivery/contact details and order-time subtotal, shipping fee, and final total.
- An order may also store the optional `?src=` link code that brought the customer in.
- A checkout lead references the product it was started for and snapshots the chosen colour names; it is independent of orders and is marked converted only by the matching `checkout_id`. Its `INCOMPLETE`/`COMPLETED` seller tag is independent of the hidden `OPEN`/`CONVERTED`/`DISMISSED` lifecycle and of real order statuses.
- A push subscription belongs to one admin user and one browser endpoint; re-subscribing the same browser updates its owner instead of duplicating the row.

Use database constraints and transactions where appropriate, especially when creating an order and its order items.

## 11. Initial API Scope

Exact paths and DTOs may change during design, but the API should cover these capabilities.

### Public endpoints
- List active products, optionally filtered by category (`GET /api/products?category=men|women`).
- Get active product details and options/variants.
- List available delivery governorates and their current shipping fees as needed by the order form.
- List the enabled cities of one governorate for the order form (`GET /api/cities?governorate=...`).
- Submit an order.

### Admin endpoints
- Admin sign-in/sign-out or session/token management, depending on the chosen authentication approach.
- Create/update/activate/deactivate products, variants, and images.
- View and manage shipping rates and destination availability.
- List orders, get order details, and update order status.
- List and manage incomplete forms, and switch their `INCOMPLETE`/`COMPLETED` tag.
- Read the push public key and register or remove this browser's notification subscription.

All admin endpoints must enforce authorization on the backend. The frontend hiding an admin button or page is not a security control.

## 12. Error Handling and Validation

- Validate request payloads on the backend.
- Return clear, consistent error responses for invalid input, unavailable products, invalid quantities, and unavailable delivery destinations.
- Handle missing records and unexpected errors safely.
- Avoid duplicate orders caused by repeated clicks or network retries where practical; consider an idempotency strategy if needed.
- Use database transactions for order creation so an order cannot be partially persisted.

## 13. Deployment and Operations

- Frontend is built for production and deployed as static assets on Cloudflare Workers (current) or Vercel.
- Supabase hosts the database, the `api` Edge Function, Auth and Storage; the browser talks to the function and to Supabase's public API over HTTPS.
- Configure the Supabase URL and publishable key through environment-specific configuration; the function URL is derived from them, so no separate API base URL is hard-coded.
- Configure CORS narrowly for the deployed frontend origin, and never ship the service-role key to the browser.
- Configure production environment variables and secrets outside the repository (Supabase function secrets, frontend-host build variables).
- Use versioned Supabase CLI migrations rather than editing the production schema by hand.
- Set up backups and verify that they can be restored before real orders are accepted.
- Log useful operational events without logging passwords, secrets, or unnecessary customer data.
- Confirm hosting plan terms, commercial-use permissions, runtime support, persistent storage, database limits, and current pricing before launch.

## 14. Acceptance Criteria for the MVP

The MVP is ready for real customers only when:

1. Customers can browse the home page and its two category pages on mobile and desktop, and each page lists only that category's active products.
2. Customers can select a product, one or more of its colours, and a quantity for each, and submit a single order.
3. The backend validates the order and recalculates product prices and shipping fees from the database.
4. The order submission rejects inactive products, invalid quantities, and unavailable delivery destinations.
5. Accepted orders and order items persist in PostgreSQL.
6. Historical orders retain the prices, item descriptions/options, destination, and shipping fee from the time of ordering.
7. The admin can securely sign in, manage products and shipping fees, view orders, and update order statuses.
8. Unauthenticated users cannot call admin-only endpoints successfully.
9. Production uses HTTPS, configured secrets, persistent storage, and a tested backup/restore process.
10. The customer receives a clear confirmation after the order is successfully saved.
11. When the total number of ordered pieces reaches the seller-configured free-shipping threshold, the shipping fee is zero and the order snapshot records that zero fee.
12. When the customer arrives through a link carrying `?src=<code>`, the saved order records that code so sales from different links can be told apart.
13. When a valid phone number is entered in an order form that is not submitted, the form is saved as one incomplete order (updated in place, never duplicated) and is reachable from the «طلبات غير مكتملة» button inside «الطلبات», tagged «غير مكتمل», without mixing into the normal orders list; submitting the real order removes it from the list, and the seller can open its details, switch its tag to «مكتمل» or back, or delete it.
14. When an order is stored, every admin device that enabled notifications receives a web push with the customer name, governorate, and total only; a notification failure does not fail the order.

## 15. Suggested Implementation Plan

1. Create the repository structure and initialize React + Vite in `frontend/`.
2. Build the responsive storefront with temporary mock product data.
3. Implement the product listing, product selection, inline order form, and validation UI using mock data.
4. Initialize the Supabase project locally and add the schema migrations.
5. Implement public product and shipping-rate endpoints as Edge Functions.
6. Implement transactional order creation and order snapshots.
7. Protect the admin functions with Supabase Auth and build product/shipping/order management behind them.
9. Connect React to the API and handle loading, success, and error states.
10. Test key flows and security rules, then deploy to the selected hosting providers.

## 16. Open Decisions — Do Not Silently Assume

Confirm these before the relevant feature is implemented:

- Final visual identity: store name, logo, colors, typography, and product photography style.
- Exact product attributes and whether variants can have different prices or stock.
- Whether stock/inventory tracking is needed for the MVP.
- ~~Whether city/area is free text or a list~~ — decided: selected from the `cities` list with a "غير ذلك" free-text fallback, plus a free-text detailed address.
- Final list of Egyptian governorates and how delivery availability is represented.
- Whether cash on delivery is the only payment method.
- Whether customers may cancel an order, and under what conditions.
- ~~Authentication strategy for the admin dashboard~~ — decided: Supabase Auth, one seller account, verified by every admin function.
- ~~Image upload/storage approach~~ — decided: Supabase Storage, with the bucket URL stored on the product image row.
- ~~ORM and migration choices~~ — decided: SQL migrations run with the Supabase CLI; no ORM. Business logic lives in Edge Functions, simple public reads may use PostgREST.
- Supabase plan (Free vs Pro): Free pauses after a week idle, Pro is $25/month.
- Final hosting plan and budget.
- ~~Custom domain~~ — decided: `dibaj.trade` (plus `www.dibaj.trade`) is served by the frontend host (currently Cloudflare). Any origin the storefront is served from must also be listed in the Edge Function's `ALLOWED_ORIGINS` secret; otherwise the page loads but every API call is blocked by CORS.
- Whether a privacy policy/terms page is needed before launch.

## 17. Instructions for AI Coding Agents

Read `AGENTS.md` before making changes. Implement in small, reviewable steps. Do not generate the entire application at once. Preserve the agreed stack and requirements, explain important decisions, and ask before making decisions listed as open above. Keep frontend and backend concerns separate, validate all business-critical values on the server, and never claim a feature is complete without running the relevant checks.
