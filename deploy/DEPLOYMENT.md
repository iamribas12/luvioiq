# LuvioIQ Production Deployment Checklist (Vercel + External Postgres + VPS Docker)

## 1. External Managed PostgreSQL (Supabase / Neon Free Tier)
1. Create a PostgreSQL project on **Neon** or **Supabase** and copy the pooled SSL `DATABASE_URL` (`?sslmode=require`).
2. Apply the initial schema to your managed Postgres database once before booting the API:
   ```bash
   psql "$DATABASE_URL" -f apps/api/migrations/001_init.sql
   ```
   *(Or paste `apps/api/migrations/001_init.sql` into the Supabase/Neon SQL Editor and execute it.)*

## 2. Cloudflare R2 Bucket & CORS Policy (Optional Direct Object Storage)
1. Create R2 bucket `luvioiq-media` and attach custom public domain `https://cdn.luvioiq.com`.
2. Apply direct browser upload CORS policy from `deploy/r2-cors.json`:
   ```bash
   npx wrangler r2 bucket cors put luvioiq-media --file deploy/r2-cors.json
   ```

## 3. Backend & Infrastructure (`redis` + `api` + `caddy` on VPS)
1. Provision `.env` on the VPS from `deploy/.env.production.example` with your external `DATABASE_URL`, `RESEND_API_KEY`, Razorpay keys/plan IDs, and `APP_URL`.
2. Validate config and start Redis 7, Go API, and Caddy automatic HTTPS:
   ```bash
   docker compose config -q
   docker compose up -d --build
   ```

## 4. Frontend & Embed SDK (Vercel Hobby Tier)
1. Import this repository in **Vercel** with **Root Directory** set to `apps/web` (`apps/web/vercel.json` handles building `apps/embed`, syncing `luvioiq-embed.js`, COOP/COEP headers for `ffmpeg.wasm`, and SPA rewrites).
2. Add Environment Variable on Vercel:
   - `VITE_API_URL=https://api.luvioiq.com`
3. Configure optional GitHub repository secrets if deploying via GitHub Actions instead of Vercel Git Integration:
   - `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`
   - `DOKPLOY_WEBHOOK_URL` (or VPS SSH deploy webhook)
