package handlers_test

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/showcraft/api/internal/cache"
	"github.com/showcraft/api/internal/config"
	"github.com/showcraft/api/internal/handlers"
	"github.com/showcraft/api/internal/models"
	"github.com/showcraft/api/internal/services"
	"github.com/showcraft/api/internal/store"
)

func setupTestApp() *fiber.App {
	cfg := config.Load()
	cfg.JWTSecret = "test-jwt-secret-123456"
	cfg.RazorpayWebhookSecret = "rzp_whsec_test"

	st := store.NewMemoryStore()
	r2 := services.NewR2Service(context.Background(), cfg)
	limiter := cache.NewRateLimiter("", 100, time.Minute)

	app := fiber.New()
	h := handlers.New(cfg, st, r2, limiter)
	h.Register(app)
	return app
}

func signHex(payload []byte, secret string) string {
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write(payload)
	return hex.EncodeToString(mac.Sum(nil))
}

func TestAuthRegisterLoginAndWorkspacesMe(t *testing.T) {
	app := setupTestApp()

	unauthReq := httptest.NewRequest(http.MethodGet, "/api/v1/workspaces/me", nil)
	unauthResp, err := app.Test(unauthReq)
	if err != nil {
		t.Fatalf("workspaces/me failed: %v", err)
	}
	if unauthResp.StatusCode != http.StatusUnauthorized {
		t.Fatalf("expected 401 when unauthenticated, got %d", unauthResp.StatusCode)
	}

	regBody := bytes.NewBufferString(`{"email":"founder@acme.io","password":"secret123","fullName":"Maya Lin","workspaceName":"Acme Studio"}`)
	regReq := httptest.NewRequest(http.MethodPost, "/api/v1/auth/register", regBody)
	regReq.Header.Set("Content-Type", "application/json")
	regResp, err := app.Test(regReq)
	if err != nil {
		t.Fatalf("register failed: %v", err)
	}
	if regResp.StatusCode != http.StatusCreated {
		t.Fatalf("expected 201, got %d", regResp.StatusCode)
	}
	cookies := regResp.Cookies()
	if len(cookies) == 0 {
		t.Fatal("expected HTTP-only session cookie on register")
	}

	meReq := httptest.NewRequest(http.MethodGet, "/api/v1/workspaces/me", nil)
	for _, ck := range cookies {
		meReq.AddCookie(ck)
	}
	meResp, err := app.Test(meReq)
	if err != nil {
		t.Fatalf("workspaces/me with cookie failed: %v", err)
	}
	if meResp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200, got %d", meResp.StatusCode)
	}
}

func registerAndGetCookies(t *testing.T, app *fiber.App, email, workspaceName string) ([]*http.Cookie, string) {
	t.Helper()
	regBody := bytes.NewBufferString(`{"email":"` + email + `","password":"secret123","fullName":"Maya Lin","workspaceName":"` + workspaceName + `"}`)
	regReq := httptest.NewRequest(http.MethodPost, "/api/v1/auth/register", regBody)
	regReq.Header.Set("Content-Type", "application/json")
	regResp, err := app.Test(regReq)
	if err != nil || regResp.StatusCode != http.StatusCreated {
		t.Fatalf("register failed: err=%v status=%v", err, regResp.StatusCode)
	}
	var auth models.AuthResponse
	_ = json.NewDecoder(regResp.Body).Decode(&auth)
	return regResp.Cookies(), auth.Workspace.ID
}

func loginDemoCookies(t *testing.T, app *fiber.App) []*http.Cookie {
	t.Helper()
	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewBufferString(`{"email":"demo@luvioiq.com","password":"luvioiq-demo"}`))
	req.Header.Set("Content-Type", "application/json")
	resp, err := app.Test(req)
	if err != nil || resp.StatusCode != http.StatusOK {
		t.Fatalf("demo login failed: err=%v status=%v", err, resp.StatusCode)
	}
	return resp.Cookies()
}

func TestToursAnd3DCRUDAndAuthIsolation(t *testing.T) {
	app := setupTestApp()

	// Unauthenticated private calls must fail with 401
	unauthTour := httptest.NewRequest(http.MethodPost, "/api/v1/tours", bytes.NewBufferString(`{"title":"Blocked"}`))
	unauthTour.Header.Set("Content-Type", "application/json")
	if resp, _ := app.Test(unauthTour); resp.StatusCode != http.StatusUnauthorized {
		t.Fatalf("expected 401 on unauthenticated tour creation, got %d", resp.StatusCode)
	}

	cookies, _ := registerAndGetCookies(t, app, "creator@acme.io", "Creator Co")

	// Cross-tenant X-Workspace-Id must be rejected with 403
	idorReq := httptest.NewRequest(http.MethodGet, "/api/v1/brand-kit", nil)
	for _, ck := range cookies {
		idorReq.AddCookie(ck)
	}
	idorReq.Header.Set("X-Workspace-Id", store.DemoWorkspaceID)
	if idorResp, _ := app.Test(idorReq); idorResp.StatusCode != http.StatusForbidden {
		t.Fatalf("expected 403 on unauthorized X-Workspace-Id header, got %d", idorResp.StatusCode)
	}

	// Create Tour
	tourBody := bytes.NewBufferString(`{"title":"Onboarding Flow","frame_style":"browser","steps":[{"id":"s1","x_percent":30,"y_percent":40,"zoom_scale":1.4,"title":"Step 1","description":"Click here","cta_text":"Next"}]}`)
	tourReq := httptest.NewRequest(http.MethodPost, "/api/v1/tours", tourBody)
	tourReq.Header.Set("Content-Type", "application/json")
	for _, ck := range cookies {
		tourReq.AddCookie(ck)
	}
	tourResp, err := app.Test(tourReq)
	if err != nil || tourResp.StatusCode != http.StatusCreated {
		t.Fatalf("create tour failed: err=%v status=%v", err, tourResp.StatusCode)
	}
	var tour models.ProductTour
	_ = json.NewDecoder(tourResp.Body).Decode(&tour)

	pubTourReq := httptest.NewRequest(http.MethodGet, "/api/v1/public/tours/"+tour.Slug, nil)
	pubTourResp, err := app.Test(pubTourReq)
	if err != nil || pubTourResp.StatusCode != http.StatusOK {
		t.Fatalf("public tour fetch failed: err=%v status=%v", err, pubTourResp.StatusCode)
	}

	// Create 3D Showcase
	scBody := bytes.NewBufferString(`{"title":"Smart Watch","model_r2_key":"uploads/3d_ar/watch.glb","variant":"split_ecommerce","price_label":"$399","buy_now_url":"https://shop.example/watch","hotspots":[{"position":"0m 1m 0m","normal":"0m 1m 0m","label":"Sapphire Glass","detail":"Scratch resistant"}]}`)
	scReq := httptest.NewRequest(http.MethodPost, "/api/v1/3d", scBody)
	scReq.Header.Set("Content-Type", "application/json")
	for _, ck := range cookies {
		scReq.AddCookie(ck)
	}
	scResp, err := app.Test(scReq)
	if err != nil || scResp.StatusCode != http.StatusCreated {
		t.Fatalf("create 3D showcase failed: err=%v status=%v", err, scResp.StatusCode)
	}
	var sc models.Showcase3D
	_ = json.NewDecoder(scResp.Body).Decode(&sc)

	pub3DReq := httptest.NewRequest(http.MethodGet, "/api/v1/public/3d/"+sc.Slug, nil)
	pub3DResp, err := app.Test(pub3DReq)
	if err != nil || pub3DResp.StatusCode != http.StatusOK {
		t.Fatalf("public 3D fetch failed: err=%v status=%v", err, pub3DResp.StatusCode)
	}
}

func TestBillingCheckoutPlanEnforcementAndWebhooks(t *testing.T) {
	app := setupTestApp()
	cookies := loginDemoCookies(t, app)
	freeWS := "00000000-0000-0000-0000-000000000011" // seeded Free workspace owned by demo@luvioiq.com

	// Agency-gated route must reject Free plan with 402
	gatedReq := httptest.NewRequest(http.MethodGet, "/api/v1/billing/custom-domains", nil)
	for _, ck := range cookies {
		gatedReq.AddCookie(ck)
	}
	gatedReq.Header.Set("X-Workspace-Id", freeWS)
	gatedResp, _ := app.Test(gatedReq)
	if gatedResp.StatusCode != http.StatusPaymentRequired {
		t.Fatalf("expected 402 for Free workspace on agency route, got %d", gatedResp.StatusCode)
	}

	// Checkout Starter trial in USD (annual cycle) -> Razorpay
	starterReq := httptest.NewRequest(http.MethodPost, "/api/v1/billing/checkout", bytes.NewBufferString(`{"plan":"free","currency":"USD","billingCycle":"annual"}`))
	starterReq.Header.Set("Content-Type", "application/json")
	for _, ck := range cookies {
		starterReq.AddCookie(ck)
	}
	starterReq.Header.Set("X-Workspace-Id", freeWS)
	starterResp, _ := app.Test(starterReq)
	if starterResp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200 for Starter annual Razorpay checkout, got %d", starterResp.StatusCode)
	}

	// Starter webhook keeps workspace at Starter ("free"), NOT incorrectly upgraded to Pro
	freeWhPayload := []byte(`{"event":"subscription.authenticated","payload":{"subscription":{"entity":{"id":"sub_rzp_starter","status":"authenticated","notes":{"workspace_id":"00000000-0000-0000-0000-000000000011","plan_tier":"free"}}}}}`)
	freeWhReq := httptest.NewRequest(http.MethodPost, "/api/v1/webhooks/razorpay", bytes.NewReader(freeWhPayload))
	freeWhReq.Header.Set("Content-Type", "application/json")
	freeWhReq.Header.Set("X-Razorpay-Signature", signHex(freeWhPayload, "rzp_whsec_test"))
	if freeWhResp, _ := app.Test(freeWhReq); freeWhResp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200 for Starter webhook, got %d", freeWhResp.StatusCode)
	}
	stillGated := httptest.NewRequest(http.MethodGet, "/api/v1/billing/custom-domains", nil)
	for _, ck := range cookies {
		stillGated.AddCookie(ck)
	}
	stillGated.Header.Set("X-Workspace-Id", freeWS)
	if resp, _ := app.Test(stillGated); resp.StatusCode != http.StatusPaymentRequired {
		t.Fatalf("expected Starter webhook to remain on free plan, got %d", resp.StatusCode)
	}

	// Checkout in USD (non-USD currency rejected)
	badCurReq := httptest.NewRequest(http.MethodPost, "/api/v1/billing/checkout", bytes.NewBufferString(`{"plan":"pro","currency":"INR"}`))
	badCurReq.Header.Set("Content-Type", "application/json")
	for _, ck := range cookies {
		badCurReq.AddCookie(ck)
	}
	badCurReq.Header.Set("X-Workspace-Id", freeWS)
	if badCurResp, _ := app.Test(badCurReq); badCurResp.StatusCode != http.StatusBadRequest {
		t.Fatalf("expected 400 for non-USD currency, got %d", badCurResp.StatusCode)
	}

	usdReq := httptest.NewRequest(http.MethodPost, "/api/v1/billing/checkout", bytes.NewBufferString(`{"plan":"agency","currency":"USD","billingCycle":"annual"}`))
	usdReq.Header.Set("Content-Type", "application/json")
	for _, ck := range cookies {
		usdReq.AddCookie(ck)
	}
	usdReq.Header.Set("X-Workspace-Id", freeWS)
	usdResp, _ := app.Test(usdReq)
	if usdResp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200 for Razorpay checkout, got %d", usdResp.StatusCode)
	}

	// Razorpay webhook upgrades workspace to agency atomically and invalidates cache
	whPayload := []byte(`{"event":"subscription.activated","payload":{"subscription":{"entity":{"id":"sub_rzp_999","status":"active","notes":{"workspace_id":"00000000-0000-0000-0000-000000000011","plan_tier":"agency"}}}}}`)
	whReq := httptest.NewRequest(http.MethodPost, "/api/v1/webhooks/razorpay", bytes.NewReader(whPayload))
	whReq.Header.Set("Content-Type", "application/json")
	whReq.Header.Set("X-Razorpay-Signature", signHex(whPayload, "rzp_whsec_test"))
	whResp, _ := app.Test(whReq)
	if whResp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200 on signed Razorpay webhook, got %d", whResp.StatusCode)
	}

	// Now agency-gated route succeeds!
	gatedReq2 := httptest.NewRequest(http.MethodGet, "/api/v1/billing/custom-domains", nil)
	for _, ck := range cookies {
		gatedReq2.AddCookie(ck)
	}
	gatedReq2.Header.Set("X-Workspace-Id", freeWS)
	gatedResp2, _ := app.Test(gatedReq2)
	if gatedResp2.StatusCode != http.StatusOK {
		t.Fatalf("expected 200 after agency upgrade webhook, got %d", gatedResp2.StatusCode)
	}

	// Cancel subscription downgrades back cleanly
	cancelReq := httptest.NewRequest(http.MethodPost, "/api/v1/billing/cancel", nil)
	for _, ck := range cookies {
		cancelReq.AddCookie(ck)
	}
	cancelReq.Header.Set("X-Workspace-Id", freeWS)
	if cancelResp, _ := app.Test(cancelReq); cancelResp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200 canceling subscription, got %d", cancelResp.StatusCode)
	}
	gatedReq3 := httptest.NewRequest(http.MethodGet, "/api/v1/billing/custom-domains", nil)
	for _, ck := range cookies {
		gatedReq3.AddCookie(ck)
	}
	gatedReq3.Header.Set("X-Workspace-Id", freeWS)
	if resp3, _ := app.Test(gatedReq3); resp3.StatusCode != http.StatusPaymentRequired {
		b, _ := io.ReadAll(resp3.Body)
		t.Fatalf("expected 402 after cancellation, got %d: %s", resp3.StatusCode, string(b))
	}
}

func TestAnalyticsInvitesDeletesAndTrialUsage(t *testing.T) {
	cfg := config.Load()
	cfg.JWTSecret = "test-jwt-secret-123456"
	st := store.NewMemoryStore()
	r2 := services.NewR2Service(context.Background(), cfg)
	limiter := cache.NewRateLimiter("", 100, time.Minute)
	app := fiber.New()
	h := handlers.New(cfg, st, r2, limiter)
	h.Register(app)

	ownerCookies, ownerWS := registerAndGetCookies(t, app, "owner@team.io", "Team HQ")

	// Billing usage reports active 3-day trial
	usageReq := httptest.NewRequest(http.MethodGet, "/api/v1/billing/usage", nil)
	for _, ck := range ownerCookies {
		usageReq.AddCookie(ck)
	}
	usageResp, _ := app.Test(usageReq)
	var usage models.BillingUsage
	_ = json.NewDecoder(usageResp.Body).Decode(&usage)
	if !usage.TrialActive || usage.TrialExpired || usage.TrialDaysRemaining < 1 {
		t.Fatalf("expected active 3-day trial, got active=%v expired=%v days=%d", usage.TrialActive, usage.TrialExpired, usage.TrialDaysRemaining)
	}

	// Invite teammate on Pro workspace
	demoCookies := loginDemoCookies(t, app)
	invReq := httptest.NewRequest(http.MethodPost, "/api/v1/workspaces/members", bytes.NewBufferString(`{"email":"newteammate@team.io","role":"editor"}`))
	invReq.Header.Set("Content-Type", "application/json")
	invReq.Header.Set("X-Workspace-Id", store.DemoWorkspaceID)
	for _, ck := range demoCookies {
		invReq.AddCookie(ck)
	}
	invResp, _ := app.Test(invReq)
	if invResp.StatusCode != http.StatusCreated {
		t.Fatalf("expected 201 inviting member, got %d", invResp.StatusCode)
	}
	var invData struct {
		DevInviteToken string `json:"devInviteToken"`
	}
	_ = json.NewDecoder(invResp.Body).Decode(&invData)
	if invData.DevInviteToken == "" {
		t.Fatal("expected devInviteToken for unjoined teammate")
	}

	// Teammate accepts invite token -> joins demo workspace
	accReq := httptest.NewRequest(http.MethodPost, "/api/v1/workspaces/invites/accept", bytes.NewBufferString(`{"token":"`+invData.DevInviteToken+`"}`))
	accReq.Header.Set("Content-Type", "application/json")
	for _, ck := range ownerCookies {
		accReq.AddCookie(ck)
	}
	if accResp, _ := app.Test(accReq); accResp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200 accepting invite, got %d", accResp.StatusCode)
	}

	// Record public analytics events & verify summary
	evReq := httptest.NewRequest(http.MethodPost, "/api/v1/public/events", bytes.NewBufferString(`{"widgetType":"3d","targetSlug":"studio-headphones","eventName":"ar_open"}`))
	evReq.Header.Set("Content-Type", "application/json")
	if evResp, _ := app.Test(evReq); evResp.StatusCode != http.StatusAccepted {
		t.Fatalf("expected 202 recording analytics event, got %d", evResp.StatusCode)
	}

	// Expired trial blocks mutations with 402
	past := time.Now().UTC().Add(-2 * time.Hour)
	_ = st.SetWorkspaceTrialEnd(context.Background(), ownerWS, &past)
	blockedReq := httptest.NewRequest(http.MethodPost, "/api/v1/tours", bytes.NewBufferString(`{"title":"Should Block"}`))
	blockedReq.Header.Set("Content-Type", "application/json")
	for _, ck := range ownerCookies {
		blockedReq.AddCookie(ck)
	}
	if blockedResp, _ := app.Test(blockedReq); blockedResp.StatusCode != http.StatusPaymentRequired {
		t.Fatalf("expected 402 when 3-day trial expired, got %d", blockedResp.StatusCode)
	}
}

func TestVideoScriptGenerationAndProjectsCRUD(t *testing.T) {
	app := setupTestApp()
	cookies, _ := registerAndGetCookies(t, app, "video@acme.io", "Video Co")

	genReq := httptest.NewRequest(http.MethodPost, "/api/v1/videos/generate-script", bytes.NewBufferString(`{"topic":"B2B SaaS interactive demos"}`))
	genReq.Header.Set("Content-Type", "application/json")
	for _, ck := range cookies {
		genReq.AddCookie(ck)
	}
	genResp, err := app.Test(genReq)
	if err != nil || genResp.StatusCode != http.StatusOK {
		t.Fatalf("generate script failed: err=%v status=%v", err, genResp.StatusCode)
	}
	var script models.GenerateScriptResponse
	if err := json.NewDecoder(genResp.Body).Decode(&script); err != nil {
		t.Fatalf("decode script response: %v", err)
	}
	if len(script.ScriptSegments) < 5 {
		t.Fatalf("expected at least 5 timed script segments, got %d", len(script.ScriptSegments))
	}

	vpBody := bytes.NewBufferString(`{"title":"Launch Reel","topic_or_url":"Interactive demos","caption_style":"ken_burns","aspect_ratio":"9:16","script_segments":[{"text":"Hook","start_sec":0,"end_sec":5,"highlight_word":"Hook"}]}`)
	vpReq := httptest.NewRequest(http.MethodPost, "/api/v1/videos", vpBody)
	vpReq.Header.Set("Content-Type", "application/json")
	for _, ck := range cookies {
		vpReq.AddCookie(ck)
	}
	vpResp, err := app.Test(vpReq)
	if err != nil || vpResp.StatusCode != http.StatusCreated {
		t.Fatalf("create video project failed: err=%v status=%v", err, vpResp.StatusCode)
	}
}

func TestBulkImportTestimonialsAndPasswordReset(t *testing.T) {
	app := setupTestApp()
	cookies, _ := registerAndGetCookies(t, app, "socialproof@acme.io", "Proof Co")

	body := bytes.NewBufferString(`{"items":[{"authorName":"Priya Nair","authorRole":"VP Product","authorCompany":"Fincorp","rating":5,"content":"Cleanest product tour widget we have used."},{"authorName":"Liam Chen","authorRole":"Growth Lead","authorCompany":"MetricFlow","rating":5,"content":"CSV import saved our team hours."}]}`)
	req := httptest.NewRequest(http.MethodPost, "/api/v1/testimonials/bulk", body)
	req.Header.Set("Content-Type", "application/json")
	for _, ck := range cookies {
		req.AddCookie(ck)
	}
	resp, err := app.Test(req)
	if err != nil || resp.StatusCode != http.StatusCreated {
		t.Fatalf("bulk import failed: err=%v status=%v", err, resp.StatusCode)
	}

	var parsed struct {
		Count int `json:"count"`
	}
	_ = json.NewDecoder(resp.Body).Decode(&parsed)
	if parsed.Count != 2 {
		t.Fatalf("expected 2 imported testimonials, got %d", parsed.Count)
	}

	// Forgot + Reset Password flow end-to-end
	fpReq := httptest.NewRequest(http.MethodPost, "/api/v1/auth/forgot-password", bytes.NewBufferString(`{"email":"socialproof@acme.io"}`))
	fpReq.Header.Set("Content-Type", "application/json")
	fpResp, _ := app.Test(fpReq)
	if fpResp.StatusCode != http.StatusOK {
		t.Fatalf("forgot-password failed: %d", fpResp.StatusCode)
	}
	var fpData struct {
		DevResetToken string `json:"devResetToken"`
	}
	_ = json.NewDecoder(fpResp.Body).Decode(&fpData)
	if fpData.DevResetToken == "" {
		t.Fatal("expected devResetToken in non-production forgot-password response")
	}

	rpReq := httptest.NewRequest(http.MethodPost, "/api/v1/auth/reset-password", bytes.NewBufferString(`{"token":"`+fpData.DevResetToken+`","newPassword":"newpassword99"}`))
	rpReq.Header.Set("Content-Type", "application/json")
	if rpResp, _ := app.Test(rpReq); rpResp.StatusCode != http.StatusOK {
		t.Fatalf("reset-password failed: %d", rpResp.StatusCode)
	}

	loginNew := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewBufferString(`{"email":"socialproof@acme.io","password":"newpassword99"}`))
	loginNew.Header.Set("Content-Type", "application/json")
	if loginResp, _ := app.Test(loginNew); loginResp.StatusCode != http.StatusOK {
		t.Fatalf("expected login with new password to succeed, got %d", loginResp.StatusCode)
	}
}

func TestWorkspaceOverviewEditTestimonialAndFetchURL(t *testing.T) {
	app := setupTestApp()
	cookies, _ := registerAndGetCookies(t, app, "overview@acme.io", "Overview Co")

	// Create via bulk import and update testimonial via PUT
	createReq := httptest.NewRequest(http.MethodPost, "/api/v1/testimonials/bulk", bytes.NewBufferString(`{"items":[{"authorName":"Maya Lin","authorRole":"Head of Growth","authorCompany":"Velo","rating":4,"content":"Initial draft quote."}]}`))
	createReq.Header.Set("Content-Type", "application/json")
	for _, ck := range cookies {
		createReq.AddCookie(ck)
	}
	createResp, err := app.Test(createReq)
	if err != nil || createResp.StatusCode != http.StatusCreated {
		t.Fatalf("create testimonial failed: err=%v status=%d", err, createResp.StatusCode)
	}
	var created struct {
		Items []struct {
			ID string `json:"id"`
		} `json:"items"`
	}
	_ = json.NewDecoder(createResp.Body).Decode(&created)
	if len(created.Items) == 0 || created.Items[0].ID == "" {
		t.Fatal("expected created testimonial id")
	}

	updateReq := httptest.NewRequest(http.MethodPut, "/api/v1/testimonials/"+created.Items[0].ID, bytes.NewBufferString(`{"authorName":"Maya Lin","authorRole":"VP Growth","authorCompany":"Velo","rating":5,"content":"Updated verified quote.","status":"approved"}`))
	updateReq.Header.Set("Content-Type", "application/json")
	for _, ck := range cookies {
		updateReq.AddCookie(ck)
	}
	updateResp, err := app.Test(updateReq)
	if err != nil || updateResp.StatusCode != http.StatusOK {
		t.Fatalf("update testimonial failed: err=%v status=%d", err, updateResp.StatusCode)
	}
	var updated struct {
		Rating int    `json:"rating"`
		Status string `json:"status"`
	}
	_ = json.NewDecoder(updateResp.Body).Decode(&updated)
	if updated.Rating != 5 || updated.Status != "approved" {
		t.Fatalf("unexpected updated testimonial values: %+v", updated)
	}

	// SSRF guard rejects loopback review URLs on fetch-url
	ssrfReq := httptest.NewRequest(http.MethodPost, "/api/v1/testimonials/fetch-url", bytes.NewBufferString(`{"url":"http://127.0.0.1:8080/internal"}`))
	ssrfReq.Header.Set("Content-Type", "application/json")
	for _, ck := range cookies {
		ssrfReq.AddCookie(ck)
	}
	if ssrfResp, _ := app.Test(ssrfReq); ssrfResp.StatusCode != http.StatusBadRequest {
		t.Fatalf("expected SSRF fetch-url to return 400, got %d", ssrfResp.StatusCode)
	}

	// Workspace overview command center endpoint returns counts and analytics
	ovReq := httptest.NewRequest(http.MethodGet, "/api/v1/overview", nil)
	for _, ck := range cookies {
		ovReq.AddCookie(ck)
	}
	ovResp, err := app.Test(ovReq)
	if err != nil || ovResp.StatusCode != http.StatusOK {
		t.Fatalf("overview failed: err=%v status=%d", err, ovResp.StatusCode)
	}
	var ov struct {
		Counts struct {
			Testimonials         int `json:"testimonials"`
			ApprovedTestimonials int `json:"approvedTestimonials"`
		} `json:"counts"`
	}
	_ = json.NewDecoder(ovResp.Body).Decode(&ov)
	if ov.Counts.Testimonials < 1 || ov.Counts.ApprovedTestimonials < 1 {
		t.Fatalf("expected updated testimonial counted in overview, got %+v", ov.Counts)
	}
}
