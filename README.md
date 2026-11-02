# Dibaj scarf store

Custom store for a small scarf business: a React storefront, an admin dashboard,
and a Supabase backend. `requirements.md` is the source of truth for scope and
decisions.

```
frontend/   React + Vite (TypeScript) — storefront and admin dashboard
supabase/   Edge Functions, SQL migrations and CLI configuration
```

The Spring Boot API this project started with was retired on the
`feature/supabase-backend` branch, where the business logic is being rebuilt as
Edge Functions. Until those functions exist, the storefront's API calls have no
server to talk to.

## Run locally

Prerequisites: Node 20+ and Docker (the Supabase CLI runs Postgres, Auth, Storage
and Studio in containers).

**Supabase** — start the local stack, then apply migrations and seed data:

```bash
npx supabase start          # prints the local API URL and anon key
npx supabase db reset       # runs supabase/migrations, then supabase/seed.sql
```

**Frontend**:

```bash
cd frontend
cp .env.example .env.local  # VITE_API_BASE_URL
npm install
npm run dev                 # http://localhost:5173  (admin at #/admin)
```

## Deploy

The frontend is static and goes on Cloudflare Workers; Supabase hosts everything
else in one project.

1. **Link the project** (once): `npx supabase link --project-ref <ref>`.
2. **Apply the schema**: `npx supabase db push`. Migrations are the only way the
   production schema changes.
3. **Deploy the functions**: `npx supabase functions deploy`. Any secret the
   functions need (`SERVICE_ROLE_KEY` is provided automatically) is set with
   `npx supabase secrets set NAME=value` and never committed.
4. **Create the seller account** in Supabase Dashboard → Authentication → Users,
   and turn off public sign-ups. Admin functions check that the caller is that
   user.
5. **Frontend on Cloudflare Workers**: root directory `frontend`, build
   `npm ci && npm run build`, deploy `npx wrangler deploy`. Add the build
   variables `VITE_API_BASE_URL`, `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_ANON_KEY`; Vite inlines them at build time, so changing them
   later requires a redeploy. Routing is hash-based (`#/products/2`, `#/admin`),
   so no rewrite rule is needed.
6. **CORS**: allow only the deployed frontend origin in the functions' shared
   response headers.

## Costs and limits

Supabase Free covers 500 MB of database, 1 GB of file storage, 5 GB of egress and
500,000 Edge Function invocations a month, with up to 2 active projects. Two
constraints matter for a live store:

- **A free project pauses after a week with no activity.** Pro is $25/month and
  keeps it running, adds daily backups (7-day retention), and raises limits
  considerably.
- **Product photos count against the 1 GB of storage**, so keep uploads
  compressed; the dashboard rejects files over 5 MB.

Free has no managed backups. Take your own before anything risky:

```bash
npx supabase db dump -f backup-$(date +%F).sql
```

## What is still to be built

- SQL migrations for the catalog, shipping rates, cities, settings, orders and
  order items, with Row Level Security.
- Edge Functions: public product/shipping/city reads, order submission with
  server-side price recalculation, and admin CRUD behind Supabase Auth.
- The frontend's API layer switched from the old REST base URL to the functions
  and Supabase client.
