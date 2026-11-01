# Dibaj scarf store

Custom store for a small scarf business: a React storefront, a Spring Boot API, and
PostgreSQL. `requirements.md` is the source of truth for scope and decisions.

```
frontend/   React + Vite (TypeScript) — storefront and admin dashboard
backend/    Spring Boot (Java 21) + Flyway migrations
```

## Run locally

Prerequisites: Java 21, Node 20+, PostgreSQL 14+ running on `localhost:5432`.

**Backend** — creates/updates the schema with Flyway on startup:

```bash
cd backend
cp .env.example .env          # fill in the database password
./mvnw spring-boot:run        # http://localhost:8080/api/health
```

Create the admin login once (prompts for username and password, stores a bcrypt hash):

```bash
cd backend
python3 create_admin.py       # needs: pip install psycopg2-binary bcrypt
```

Tests: `cd backend && ./mvnw test` (uses in-memory H2, no database needed).

**Frontend**:

```bash
cd frontend
cp .env.example .env.local    # VITE_API_BASE_URL=http://localhost:8080
npm install
npm run dev                   # http://localhost:5173  (admin at #/admin)
```

## What deployment costs

Only the backend really costs money: it needs a long-lived JVM, which rules out
static and serverless hosts. Prices below are the providers' list prices as of
October 2026 — confirm them at checkout, since they change.

| Setup | Per month | Cold start | Database |
|---|---|---|---|
| Render Free + Neon Free | $0 | ~1 min after 15 minutes idle | Neon Free, no expiry |
| **Render Starter + Neon Free** | **$7** | none — always on | Neon Free, no expiry |
| Fly.io Machine + Neon Free | $3.69 (512 MB) / $6.70 (1 GB) | none — always on | Neon Free, no expiry |
| Railway Hobby (app and Postgres together) | ~$7.50–8 | none — always on | Postgres with volume backups |

A custom domain adds about $1/month (~$10–12/year). Render's Hobby workspace itself
is $0; the $7 is the backend's compute plan. Render's own Postgres is *not* part of
the $7 — its cheapest paid plan is about $6/month, and the free one expires after
30 days, which is why the database stays on Neon.

**Recommended for launch: Render Starter + Neon Free.** It is exactly $7, adds no
new account, and is one dropdown change from the free path below. A one-minute cold
start is the first thing a customer would notice.

### The three differences from the free steps

1. **Instance type `Starter`** (0.5 CPU / 512 MB) instead of `Free` in step 2. The
   container caps the heap at 70% of RAM; the app boots in ~13 s and settles at
   about 285 MB resident, so 512 MB is enough for a small store. Bursts of large
   photo uploads are the one thing that could want more; the next plan up
   (1 CPU / 2 GB) is $25/month.
2. **Admins can be created from the Render Shell** (paid services have one) instead
   of step 6 on your machine — still the same script and the same Neon URL.
3. **Everything else is identical**, including step 5's exact `CORS_ALLOWED_ORIGINS`
   and the `same-site=none` cookie (see *When you add a real domain* below).

### What stays free, and where the ceilings are

- **Neon Free**: 100 compute-hours/month, 1 GB storage per project, a 6-hour
  restore window, and **no scheduled backups**. Product photos live in the
  database, so 1 GB of storage is the limit to watch, and `pg_dump` below is the
  backup you actually own. Outgrowing it means Neon Launch (~$15/month typical).
- **Render Hobby**: includes about 5 GB/month of bandwidth, then a per-GB charge.
  Every product photo a customer loads counts, so this is the number to watch
  after launch.

## Deploy — Cloudflare for the frontend, Render for the app, Neon for the database

These steps work for both the $0 and the $7/month setup; the only difference is the
instance type in step 2.

Three services, because **Render's free Postgres expires 30 days after creation**
and has no backups — fine for a demo, not for orders you want to keep. Neon's free
Postgres has no expiry. The frontend is static, so it goes on Cloudflare Pages; only
the backend needs a long-running container.

The backend ships as a container ([backend/Dockerfile](backend/Dockerfile)), so the
same image works on Render, Fly.io, or a VPS.

1. **Database — Neon.** Create a project, copy its connection string, and prefix it
   for JDBC: `jdbc:postgresql://<host>/<db>?sslmode=require`. Keep the user/password.
2. **Backend — Render → New → Web Service.** Point it at this repository, root
   directory `backend`, runtime **Docker**, instance type **Free** ($0, sleeps) or
   **Starter** ($7, always on). Environment:

   | Variable | Value |
   |---|---|
   | `SPRING_PROFILES_ACTIVE` | `prod` |
   | `SPRING_DATASOURCE_URL` | the `jdbc:postgresql://…?sslmode=require` URL |
   | `SPRING_DATASOURCE_USERNAME` | Neon user |
   | `SPRING_DATASOURCE_PASSWORD` | Neon password |
   | `CORS_ALLOWED_ORIGINS` | the frontend URL from step 4 (add it after step 4) |

   Flyway runs `V1…V4` on first boot, so the schema and seed data (governorates,
   cities, shipping rates) appear automatically.
3. **Verify the API**: `https://<backend>.onrender.com/api/health` → 200, then
   `/api/cities?governorate=القاهرة` → the seeded city list.
4. **Frontend — Cloudflare Workers, deployed with static assets.** Connect the repo
   to a Worker and set **Root directory** `frontend`, **Build command**
   `npm ci && npm run build`, **Deploy command** `npx wrangler deploy`.
   [frontend/wrangler.jsonc](frontend/wrangler.jsonc) pins `assets.directory` to
   `./dist`, and that line is the difference between a working site and a blank one:
   `dist/` is gitignored, so it exists only after a build, and a deploy that uploads
   the project directory instead serves `index.html` pointing at `/src/main.tsx` —
   TypeScript no browser can execute, with no CSS either. Also add the build
   variable `VITE_API_BASE_URL=https://<backend>.onrender.com`: Vite inlines it at
   build time, so changing the API URL later requires a redeploy, not just an env
   edit. Only committed, pushed code is built, and `name` in the Wrangler config
   must match the Worker that owns the hostname. No rewrite rule or SPA fallback is
   needed — routing is hash-based (`#/products/2`, `#/admin`).
5. **Close the loop**: set `CORS_ALLOWED_ORIGINS` on the backend to the exact
   frontend origin (`https://<worker>.<account>.workers.dev`, no trailing slash) and redeploy
   it. CORS allows credentials, and any origin not listed is refused.
6. **Create the production admin** from your machine (free instances have no shell):

   ```bash
   cd backend
   SPRING_DATASOURCE_URL="jdbc:postgresql://<neon-host>/<db>?sslmode=require" \
   SPRING_DATASOURCE_USERNAME="..." SPRING_DATASOURCE_PASSWORD="..." \
   python3 create_admin.py
   ```

7. **Smoke test as a customer and as the seller**: place an order, check it appears
   under `#/admin`, sign in, change a status, and confirm `https://<backend>/api/admin/orders`
   returns 401 in a private window (no session).

### What the free tiers cost you

On the $7 plan the cold start and the missing shell go away, because the instance is
always on and paid services have one. The Neon and backup notes apply either way.

- **Cold starts.** A free Render web service spins down after 15 minutes of no
  traffic and takes about a minute to wake. The first visitor after a quiet period
  waits. Keeping it warm with a periodic ping uses roughly 744 of the 750 free
  instance hours a month, so don't keep a second free web service warm.
- **No managed backups.** Take one before anything risky:
  `pg_dump "<neon-url>" -Fc -f backup-$(date +%F).dump`. Product photos live in the
  database, so this dump is also your media backup.
- **Neon suspends an idle database** and wakes in about a second — much cheaper than
  the one-minute web-service spin-up.
- **Free Render has no shell or one-off jobs**, which is why step 6 runs locally.

### When you add a real domain

Serve the store and the API from one registrable domain (e.g. `store.example.com` and
`api.example.com`). They are then same-site, so change
`server.servlet.session.cookie.same-site` to `lax` in
[application-prod.properties](backend/src/main/resources/application-prod.properties)
— stricter, and the admin session keeps working. On separate free subdomains the
`none` setting is what lets the admin cookie travel cross-site at all.
