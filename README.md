# ShowCraft

**ShowCraft** is a B2B & creator visual media platform unifying five client-accelerated studios into one dynamic, Brand Kit–driven workspace:

1. **3D/AR Showcases** — Interactive `@google/model-viewer` studio with camera presets, hotspots, lighting, AR Quick Look, and direct Cloudflare R2 `.glb` uploads.
2. **Video Testimonials** — "Wall of Love" collector, moderation queue, and responsive embed builder.
3. **Clickable Product Tours** — Interactive hotspot & step-by-step product walkthrough builder.
4. **Faceless Reels** — Off-main-thread Web Worker + `FFmpeg.wasm` video/caption stitching studio.
5. **Auto-Branded Carousels** — `OffscreenCanvas` slide deck renderer synced in real time to your Brand Kit.

## Architecture

- **Frontend (`apps/web`)**: React 19, TypeScript, Vite, Meta StyleX + Tailwind CSS, TanStack Query, Zustand, `React.lazy()` code-splitting per studio, dynamic CSS variables (`--brand-primary`, `--brand-font`, etc.).
- **Embed SDK (`apps/embed`)**: Isolated Shadow DOM Web Component (`<showcraft-embed>`) using CSS Container Queries (`@container`) for zero CSS collisions on Shopify, WordPress, or Webflow.
- **Backend (`apps/api`)**: Go (Fiber v2), PostgreSQL (`pgx/v5`), Redis (`go-redis/v9`), Cloudflare R2 presigned URLs, Brand Kit URL scraper, Razorpay webhook verification, `air` hot reload, multi-stage Docker image.
- **Deployment & CI/CD**: Cloudflare Pages (frontend), Dokploy + Caddy reverse proxy on a budget VPS (API + Postgres + Redis), GitHub Actions (`go test ./...`, `tsc --noEmit`, Cloudflare Pages deploy, Dokploy webhook).

## Quick Start (Local Development)

### 1. Backend (Go Fiber)
```powershell
cd apps/api
cp ../../.env.example .env
go run ./cmd/server
# Or with hot reload:
air
```

### 2. Frontend (React 19 + Vite)
```powershell
cd apps/web
npm install
npm run dev
```

### 3. Embed SDK
```powershell
cd apps/embed
npm install
npm run build
```

### 4. Production Stack (Docker / Dokploy)
```powershell
docker compose up -d --build
```
