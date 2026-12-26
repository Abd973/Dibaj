# Dibaj scarf store

Custom store for a small scarf business: a React storefront, an admin dashboard,
and a Supabase backend. `requirements.md` is the source of truth for scope and
decisions.

```
frontend/   React + Vite (TypeScript) — storefront and admin dashboard
supabase/   SQL migrations, the `api` Edge Function, and CLI configuration
```

Supabase hosts Postgres, the `api` Edge Function, Auth (seller account) and
Storage (product photos). Vercel serves the static frontend.

## How it works

- One Edge Function, `api`, serves every route under
  `https://<project-ref>.supabase.co/functions/v1/api`. Public routes need no
  token; `/admin/*` verifies the Supabase Auth JWT **and** that the user is in
  `public.admins`.
- Orders are created by `place_order()` in Postgres in one transaction. Prices
  and shipping come from the database, and item/price/destination snapshots are
  stored at order time.
- `?src=<code>` link tags are saved as `orders.source` (label only) and shown and
  filterable in the dashboard.
- Once a valid phone is entered, order forms are saved to `checkout_leads` even
  if never submitted. They are listed from the «طلبات غير مكتملة» button beside
  «تحديث» in «الطلبات», tagged «غير مكتمل» / «مكتمل», with details and delete.
  Submitting the real order marks the lead `CONVERTED`.
- Admins can enable web-push notifications per device from the orders page. New
  orders send every subscribed device a notice with customer name, governorate,
  and total only (no phone/address), opening `/admin/orders` when tapped.
- Row Level Security is on everywhere. Only the service role behind the function
  writes orders, leads, push subscriptions and admin data.

## Run locally

Requires Node 20+, Docker (for local Supabase), and the root Supabase CLI dev
dependency.

```bash
npx supabase start          # prints local API URL, anon key, service key
npx supabase db reset       # applies migrations + seed.sql
npx supabase functions serve api
```

If `npx supabase` fails with a snap error, use
`node_modules/@supabase/cli-linux-x64/bin/supabase` instead.

Then point the frontend at the local URL/anon key printed by `supabase start`:

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev                 # http://localhost:5173  (admin at /admin)
```

## Tests

Runs against a scratch Postgres database (no Supabase or Docker needed); run from
the repo root so relative migration paths resolve:

```bash
createdb dibaj_test
psql -d dibaj_test -v ON_ERROR_STOP=1 -f supabase/tests/place_order_multi_color.sql
```

It prints `ALL TESTS PASSED` on success. Frontend checks: `cd frontend && npm run
build && npm run lint`. The Edge Function type-checks with
`npx --yes deno check --node-modules-dir=auto supabase/functions/api/index.ts`.

## Deploy

```bash
npx supabase link --project-ref <ref>          # already done
npx supabase db push                           # apply migrations
npx supabase secrets set ALLOWED_ORIGINS=https://dibaj.trade,https://www.dibaj.trade,https://dibaj-tau.vercel.app
npx supabase functions deploy api
```

`ALLOWED_ORIGINS` narrows CORS to the listed origins (localhost only if unset).
Add every origin the frontend is served from. Secrets apply without redeploying.

**Web-push keys (one time).** Generate a VAPID key pair and set it as secrets:

```bash
npx --yes deno eval '
import * as webpush from "jsr:@negrel/webpush@0.5.0";
const keys = await webpush.generateVapidKeys({ extractable: true });
console.error("public key:", await webpush.exportApplicationServerKey(keys));
console.log(JSON.stringify(await webpush.exportVapidKeys(keys)));
' > /tmp/vapid.json

test -s /tmp/vapid.json && echo "key file ready"   # stop if empty
npx supabase secrets set VAPID_KEYS="$(cat /tmp/vapid.json)" VAPID_SUBJECT=mailto:you@example.com
rm /tmp/vapid.json
npx supabase secrets list
```

`VAPID_KEYS` is a one-line JSON object of `publicKey`/`privateKey` JWK objects.
An empty value shows digest `e3b0c442...` (SHA-256 of empty); a real key shows
another digest. Redeploy the function after setting secrets the first time.
Changing the key pair invalidates existing subscriptions (toggle off/on again on
each device). `VAPID_SUBJECT` must be a `mailto:` or `https:` contact.

For local `functions serve`, put the same values in `supabase/functions/.env`
(git-ignored, single-quoted JSON) and restart the server.

**Seller account.** Create the user in Supabase Dashboard → Authentication →
Users, then allow-list it and disable public sign-ups:

```sql
insert into public.admins (user_id)
select id from auth.users where email = 'seller@example.com';
```

**Frontend on Vercel.** Root directory `frontend`, build `npm ci && npm run
build`, output `dist`, env vars `VITE_SUPABASE_URL` and
`VITE_SUPABASE_PUBLISHABLE_KEY` (inlined at build time, so redeploy after
changing them). `frontend/vercel.json` rewrites `/women`, `/men`, `/reviews`,
`/admin*` to `index.html`. `frontend/wrangler.jsonc` is an unused Cloudflare
Pages alternative.

**API changes.** Keep the gap between schema, frontend and function deploys
short. For breaking/contract changes, deploy schema first, then frontend, then
the function; additive changes work in any order. Back up first:
`npx supabase db dump -f backup-$(date +%F).sql`.

**Mobile push test.** On each admin Android Chrome over HTTPS, open
`/admin/orders`, tap «تفعيل الإشعارات», allow notifications, then place a test
order. Repeat per device; «إيقاف الإشعارات» removes that device.

## Costs and limits

Supabase Free: 500 MB database, 1 GB storage, 5 GB egress, 500k Edge Function
invocations/month. A free project pauses after a week of inactivity; Pro
($25/month) keeps it running, adds 7-day backups, and raises limits. Free has no
managed backups — dump before risky changes. Product photos count toward 1 GB
(max 5 MB each upload).

## Before taking real orders

- Set governorate shipping fees (seeded at 0) and add the seller `admins` row.
- Add products, variants and photos (each product needs «حريمي» or «رجالي»),
  then place a test order and check it in the dashboard.
- Add real reviews: `customerReviews` in `frontend/src/config.ts` with photos in
  `frontend/public/reviews/`, or upload screenshots from «آراء العملاء».
- Confirm `ALLOWED_ORIGINS` covers every live origin, and enable push
  notifications on the seller's phone.
