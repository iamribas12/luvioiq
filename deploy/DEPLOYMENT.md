# LuvioIQ Production Deployment Checklist (Vercel + Neon Postgres + Shared VPS Caddy)

## 1. External Managed PostgreSQL (Neon / Supabase Free Tier)
1. Copy the pooled SSL `DATABASE_URL` (`?sslmode=require`).
2. Apply the initial schema to your database once before booting the API:
   ```bash
   psql "$DATABASE_URL" -f apps/api/migrations/001_init.sql
   ```
   *(Or paste `apps/api/migrations/001_init.sql` into the Neon / Supabase SQL Editor and click Run.)*

## 2. Cloudflare R2 Bucket & CORS Policy
1. In bucket `luvioiq-media`, enable R2.dev public URL (or custom domain) and set `R2_PUBLIC_URL`.
2. Apply direct browser upload CORS policy from `deploy/r2-cors.json`:
   ```bash
   npx wrangler r2 bucket cors put luvioiq-media --file deploy/r2-cors.json
   ```

## 3. Backend (`redis` + `luvioiq-api`) on Existing VPS Caddy Network
1. Copy `deploy/.env.production.example` to `.env` on the VPS (`.env` is gitignored — never commit it).
2. Add the block from `deploy/Caddyfile` (`luvioiq-api.duckdns.org -> reverse_proxy luvioiq-api:8080`) to your existing VPS Caddyfile in `quick-freight-enterprise` and reload Caddy:
   ```bash
   docker exec <your-caddy-container> caddy reload --config /etc/caddy/Caddyfile
   ```
3. Validate Compose and start `redis` + `luvioiq-api` (no host port exposure, proxied internally via `quick-freight-enterprise_default`):
   ```bash
   docker compose config -q
   docker compose up -d --build
   ```

## 4. Frontend & Embed SDK (Vercel Hobby Tier)
1. Import this repository in **Vercel** with **Root Directory** set to `apps/web` (`apps/web/vercel.json` builds `apps/embed`, syncs `luvioiq-embed.js`, injects COOP/COEP headers for `ffmpeg.wasm`, and sets SPA rewrites).
2. Add Environment Variable on Vercel:
   - `VITE_API_URL=https://luvioiq-api.duckdns.org`
3. Optional GitHub Actions secrets for CI-triggered Vercel deploy: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`.
