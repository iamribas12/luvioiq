package server_test

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/showcraft/api/internal/cache"
	"github.com/showcraft/api/internal/config"
	"github.com/showcraft/api/internal/server"
	"github.com/showcraft/api/internal/services"
	"github.com/showcraft/api/internal/store"
)

func TestSplitCORSAndSecurityHeaders(t *testing.T) {
	cfg := config.Load()
	cfg.AppEnv = "production"
	cfg.AppURL = "https://app.luvioiq.com"
	cfg.CORSOrigins = ""

	st := store.NewMemoryStore()
	r2 := services.NewR2Service(context.Background(), cfg)
	limiter := cache.NewRateLimiter("", 100, time.Minute)
	app := server.NewApp(cfg, st, r2, limiter)

	// 1. Public embed route allows any customer origin (e.g. Shopify storefront)
	pubReq := httptest.NewRequest(http.MethodGet, "/api/v1/public/embeds/luvioiq-hq", nil)
	pubReq.Header.Set("Origin", "https://customer-store.myshopify.com")
	pubResp, err := app.Test(pubReq)
	if err != nil {
		t.Fatalf("public embed request failed: %v", err)
	}
	if got := pubResp.Header.Get("Access-Control-Allow-Origin"); got != "*" {
		t.Fatalf("expected Access-Control-Allow-Origin '*' on public route, got %q", got)
	}
	if got := pubResp.Header.Get("X-Content-Type-Options"); got != "nosniff" {
		t.Fatalf("expected X-Content-Type-Options 'nosniff', got %q", got)
	}

	// 2. Private /api/v1/* route must NOT allow arbitrary third-party origin
	privBadReq := httptest.NewRequest(http.MethodGet, "/api/v1/workspaces/me", nil)
	privBadReq.Header.Set("Origin", "https://evil-site.example")
	privBadResp, err := app.Test(privBadReq)
	if err != nil {
		t.Fatalf("private route failed: %v", err)
	}
	if got := privBadResp.Header.Get("Access-Control-Allow-Origin"); got != "" {
		t.Fatalf("expected empty Access-Control-Allow-Origin for untrusted origin, got %q", got)
	}
	if got := privBadResp.Header.Get("X-Frame-Options"); got != "DENY" {
		t.Fatalf("expected X-Frame-Options 'DENY' on private route, got %q", got)
	}

	// 3. Private /api/v1/* route allows configured APP_URL
	privOkReq := httptest.NewRequest(http.MethodGet, "/api/v1/workspaces/me", nil)
	privOkReq.Header.Set("Origin", "https://app.luvioiq.com")
	privOkResp, err := app.Test(privOkReq)
	if err != nil {
		t.Fatalf("private route with APP_URL failed: %v", err)
	}
	if got := privOkResp.Header.Get("Access-Control-Allow-Origin"); got != "https://app.luvioiq.com" {
		t.Fatalf("expected Access-Control-Allow-Origin 'https://app.luvioiq.com', got %q", got)
	}
}
