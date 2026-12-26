# Dibaj scarf store

Custom store for a small scarf business: a React storefront, an admin dashboard,
and a Supabase backend. `requirements.md` is the source of truth for scope and
decisions.

```
frontend/   React + Vite (TypeScript) — storefront and admin dashboard
supabase/   SQL migrations, the `api` Edge Function, and CLI configuration
```

Supabase hosts everything server-side: Postgres, the `api` Edge Function, Auth for
the seller account, and Storage for product photos. Vercel serves the static
frontend.

## How the pieces fit

- **One Edge Function, `api`.** It exposes the REST paths the frontend already
  used (`/products`, `/cities`, `/orders`, `/admin/...`) and is reachable at
  `https://<project-ref>.supabase.co/functions/v1/api`.
- **Public routes** (catalogue, shipping fees, cities, settings, order
  submission) need no token.
- **Admin routes** verify the Supabase Auth JWT *and* that the user is listed in
  `public.admins`. A valid session alone is not enough.
- **Order placement** calls `place_order()` in Postgres, so the order and its
  items (one per ordered colour) are written in one transaction and every price
  comes from the database.
- **Order link tags.** A shared link can carry `?src=<code>`, for example
  `https://dibaj.trade/women?src=my-ad` for one ad and
  `https://dibaj.trade/women?src=cs` for another seller. The storefront remembers
  the code for the browsing session and sends it with the order, and
  `place_order()` stores it in `orders.source`. It is a label only — never used
  for prices, availability, or access — so sales can be split outside the site.
  The dashboard shows the tag on each order and can filter the list by source.
  A link without `?src=` stores nothing.
- **Abandoned-checkout leads (incomplete orders).** Once a valid phone is entered,
  the form is saved to `checkout_leads` — with the name, chosen colours, any
  delivery fields filled so far, and the link source when present — even if the
  customer never presses «إرسال الطلب», regardless of which link brought them in.
  One `checkoutId` per form means repeated saves (on blur, and when the page closes
  or the form is left) update the same row instead of adding duplicates.
  Incomplete forms are opened from the «طلبات غير مكتملة» button beside «تحديث»
  inside «الطلبات», so they never mix into the normal orders list. Each shows a
  «غير مكتمل» / «مكتمل» tag with a details view and delete action like an order.
  The seller can move the tag to «مكتمل» or back. A submitted order marks that
  lead `CONVERTED` and removes it from the list. A lead is never an order: it has
  no prices or totals, and only a phone is required.
- **New-order web push.** Each admin can enable notifications on each phone or
  browser from the toggle above the orders list. The browser's push subscription
  is stored in `push_subscriptions` and owned by that admin's user id. After an
  order is stored, the Edge Function sends every subscribed device a minimal
  notice — customer name, governorate, and total only, no phone number,
  address, or order lines — and opens `/admin/orders` when tapped. A notification failure is
  logged and never fails the order. The VAPID key pair lives in the function
  secrets, never in the frontend or the repository.
- **Row Level Security** is on everywhere. The anon key can read only active
  products, enabled shipping rates/cities, and the settings row; orders, order
  items, checkout leads, push subscriptions and the admin list are unreadable to
  it. Only the service role behind the function writes.

## Run locally

Prerequisites: Node 20+, Docker (for the local Supabase stack), and the Supabase
CLI (installed at the repository root as a dev dependency).

```bash
npx supabase start          # prints the local API URL, anon key and service key
npx supabase db reset       # applies supabase/migrations, then supabase/seed.sql
npx supabase functions serve api
```

If `npx supabase` fails with a snap error on this machine, call the vendored
binary directly: `node_modules/@supabase/cli-linux-x64/bin/supabase`.

Point the frontend at the local stack — use the URL and **anon key** printed by
`supabase start` (the publishable key is the anon key locally):

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev                 # http://localhost:5173  (admin at /admin)
```

## Tests

`supabase/tests/place_order_multi_color.sql` exercises the order function end to
end — per-colour quantities, duplicate-colour folding, free shipping on total
pieces, the price snapshot, every rejection path, and that anon cannot execute
it. It needs only a scratch Postgres database, no Supabase project or Docker:

```bash
createdb dibaj_test
psql -d dibaj_test -v ON_ERROR_STOP=1 -f supabase/tests/place_order_multi_color.sql
```

It prints `ALL TESTS PASSED` on success. Run it from the repository root so the
relative `\i` paths to the migrations resolve, and drop the database afterwards.

## Deploy

Database and function:

```bash
npx supabase link --project-ref <ref>          # already done for this project
npx supabase db push                           # applies migrations
npx supabase secrets set ALLOWED_ORIGINS=https://dibaj.trade,https://www.dibaj.trade,https://dibaj-tau.vercel.app
npx supabase functions deploy api
```

`ALLOWED_ORIGINS` (comma separated) narrows CORS; without it the function only
allows localhost, so the deployed site's browser calls will be rejected. It is a
function secret, so `secrets set` takes effect without redeploying, but every
public origin the storefront is served from must be listed — currently the custom
domain `https://dibaj.trade` (and its `www` host) plus the `*.vercel.app` URL.
Add a new entry here whenever another domain is pointed at the frontend, or that
domain will load the page yet fail every API call with "تعذر الاتصال بالخادم".

**Web-push keys (needed once).** Generate a VAPID key pair and store it as a
function secret. Run this from the repository root; it prints only the public
key, so redirect the JSON to a file and keep it out of git:

```bash
npx --yes deno eval '
import * as webpush from "jsr:@negrel/webpush@0.5.0";
const keys = await webpush.generateVapidKeys({ extractable: true });
console.error("public key:", await webpush.exportApplicationServerKey(keys));
console.log(JSON.stringify(await webpush.exportVapidKeys(keys)));
' > /tmp/vapid.json

npx supabase secrets set VAPID_KEYS="$(cat /tmp/vapid.json)" VAPID_SUBJECT=mailto:you@example.com
rm /tmp/vapid.json
```

`VAPID_SUBJECT` must be a `mailto:` or `https:` contact, so the push services can
reach you if something goes wrong. Changing the key pair invalidates existing
subscriptions: every admin must toggle notifications off and on again. Deleting
`VAPID_KEYS` only disables notifications; orders and the rest of the dashboard
keep working.

For local development (`npx supabase functions serve api`), hosted secrets are
not visible. Put the same two values in `supabase/functions/.env` (which is
git-ignored), keeping the JSON on one line inside single quotes:

```dotenv
VAPID_KEYS='{"publicKey":"...","privateKey":"..."}'
VAPID_SUBJECT=mailto:you@example.com
```

Restart `functions serve` after changing that file.

**Create the seller account.** Supabase Dashboard → Authentication → Users → Add
user (email + password), then allow-list it:

```sql
insert into public.admins (user_id)
select id from auth.users where email = 'seller@example.com';
```

Turn off public sign-ups in Authentication → Providers, and never add a
registration form: the allow-list is what makes a dashboard account.

**Frontend on Vercel (current setup).** Vercel serves the storefront; Cloudflare
is used only for DNS on `dibaj.trade`. Import the repository, set root directory
`frontend`, build command `npm ci && npm run build`, output directory `dist`, and
add the build environment variables `VITE_SUPABASE_URL` and
`VITE_SUPABASE_PUBLISHABLE_KEY`. Vite inlines them at build time, so changing
either requires a redeploy. Routing uses real paths (`/`, `/women`, `/men`,
`/reviews`, `/admin`); `frontend/vercel.json` rewrites those paths to `index.html`
so a direct visit or refresh works.

**Frontend on Cloudflare (optional alternative).** `frontend/wrangler.jsonc`
uploads only `dist/` and sets `not_found_handling` to
`single-page-application`, which plays the same role as the Vercel rewrites.
It is kept as an alternative only; the live frontend is on Vercel. Build and
deploy with:

```bash
cd frontend
npm run build
npx wrangler deploy
```

### Deploying a release that changes the API contract

The category and reviews release adds `products.category` (required for admin
writes) and the `reviews` table plus `review-images` bucket. Keep the gap between
the API and frontend deploys short:

1. Back up first: `npx supabase db dump -f backup-$(date +%F).sql`.
2. Apply the schema (`npx supabase db push`). This is additive and safe for the
   old frontend; existing products are backfilled to «حريمي».
3. Deploy the frontend to Vercel.
4. Deploy the function (`npx supabase functions deploy api`) last.

Between steps 3 and 4 the new frontend talks to the old function: category pages
show every product, and category changes in the dashboard are ignored. The old
function is never paired with the new required validation, so admin writes do not
fail. Once step 4 finishes, filtering is live.

Do not deploy the function before the frontend: the old dashboard does not send a
category, so saving products would be rejected until the new frontend is live.

### Order-source and abandoned-lead release

Three migrations ship together:

- `20261212090000_order_source.sql` adds `orders.source` and gives `place_order`
  an optional source argument.
- `20261214090000_checkout_leads.sql` adds `checkout_leads` and
  `save_checkout_lead()` for forms that are filled in but not submitted.
- `20261217090000_checkout_lead_tag.sql` adds the `INCOMPLETE`/`COMPLETED` seller
  tag shown on leads inside the orders list.

Deploy in this order:

1. Back up: `npx supabase db dump -f backup-$(date +%F).sql`.
2. Apply the schema: `npx supabase db push`.
3. Deploy the function: `npx supabase functions deploy api`.
4. Deploy the frontend.

The new order-source argument defaults to `null`, and lead saving is optional, so
the old function and the old frontend keep placing orders (with no tag and no
leads) between steps 2 and 4.

### New-order push release

- `20261219090000_push_subscriptions.sql` adds `push_subscriptions`, readable and
  writable only by the service role (RLS is on with no policies).
- Set `VAPID_KEYS` and `VAPID_SUBJECT` as function secrets before deploying, as
  shown in **Deploy**. Without them orders still work; only notifications are
  skipped, and the toggle cannot subscribe.
- Deploy the function, then the frontend. The service worker is the static file
  `frontend/public/sw.js`, served at `/sw.js`.
- On each admin phone, open `/admin/orders` over HTTPS (localhost is the only
  non-HTTPS exception), tap «تفعيل الإشعارات», allow notifications, then place a
  test order. Android Chrome supports this without installing the app.
- Each admin does this once per browser. To stop notices on one device, tap
  «إيقاف الإشعارات» on that device.

## Costs and limits

Supabase Free covers 500 MB of database, 1 GB of file storage, 5 GB of egress and
500,000 Edge Function invocations a month, with up to 2 active projects:

- **A free project pauses after a week with no activity.** Pro is $25/month, keeps
  it running, adds daily backups (7 days), and raises the limits.
- **Photos count against the 1 GB of storage**; the dashboard rejects files over
  5 MB.
- Free has no managed backups. Take one before anything risky:

  ```bash
  npx supabase db dump -f backup-$(date +%F).sql
  ```

## Before taking real orders

- Set shipping fees for the governorates you deliver to (they are seeded at 0).
- Add the seller account and its `admins` row.
- Add products, variants and photos, then place a test order and check it in the
  dashboard. Each product must be assigned to «حريمي» or «رجالي»; the migration
  puts all existing products in «حريمي», so review that list after deploying.
- Add real customer feedback to `customerReviews` in `frontend/src/config.ts` and
  put the photos in `frontend/public/reviews/`. This is the strip shown inside
  «حريمي» and «رجالي»; it stays hidden until that list has at least one entry.
  Never add an invented review.
- Upload the screenshots for the home page's `/reviews` page from the dashboard
  («آراء العملاء»). Until one is uploaded, that page falls back to the
  `customerReviews` screenshots above.
- Confirm `ALLOWED_ORIGINS` lists every origin the site is served from
  (`https://dibaj.trade`, `https://www.dibaj.trade`, the Vercel URL).
