package services_test

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"

	"github.com/showcraft/api/internal/config"
	"github.com/showcraft/api/internal/models"
	"github.com/showcraft/api/internal/services"
)

func TestValidatePublicURLBlocksLocalhostAndPrivateIPs(t *testing.T) {
	blocked := []string{
		"",
		"http://localhost:8080",
		"http://127.0.0.1/admin",
		"http://192.168.1.10",
		"http://10.0.0.1",
		"ftp://example.com",
	}
	for _, raw := range blocked {
		if _, err := services.ValidatePublicURL(raw); err == nil {
			t.Fatalf("expected URL %q to be blocked", raw)
		}
	}

	u, err := services.ValidatePublicURL("luvioiq.com")
	if err != nil {
		t.Fatalf("expected valid public url, got err: %v", err)
	}
	if u.Scheme != "https" || u.Host != "luvioiq.com" {
		t.Fatalf("unexpected parsed URL: %+v", u)
	}
}

func TestParseBrandKitWithGoquery(t *testing.T) {
	html := `
		<html>
			<head>
				<title>Acme Robotics</title>
				<meta name="theme-color" content="#ff5500" />
				<link rel="icon" href="/assets/favicon.svg" />
				<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@600;700&family=Inter:wght@400;500" rel="stylesheet" />
			</head>
			<body style="background:#0B1120;color:#22D3EE"></body>
		</html>
	`
	base, _ := url.Parse("https://acme.example/home")
	kit, err := services.ParseBrandKitWithGoquery(base, strings.NewReader(html))
	if err != nil {
		t.Fatalf("goquery parse failed: %v", err)
	}
	if kit.PrimaryColor != "#FF5500" {
		t.Fatalf("expected primary #FF5500, got %q", kit.PrimaryColor)
	}
	if kit.HeadingFont != "Space Grotesk" {
		t.Fatalf("expected heading font 'Space Grotesk', got %q", kit.HeadingFont)
	}
	if kit.BodyFont != "Inter" {
		t.Fatalf("expected body font 'Inter', got %q", kit.BodyFont)
	}
	if kit.LogoURL != "https://acme.example/assets/favicon.svg" {
		t.Fatalf("expected resolved favicon url, got %q", kit.LogoURL)
	}
}

func TestWebhookSignatures(t *testing.T) {
	payload := []byte(`{"type":"checkout.session.completed"}`)
	secret := "whsec_test_123"

	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte("1700000000."))
	mac.Write(payload)
	sig := hex.EncodeToString(mac.Sum(nil))
	header := "t=1700000000,v1=" + sig

	if !services.VerifyStripeSignature(payload, header, secret) {
		t.Fatal("expected valid Stripe signature")
	}
	if services.VerifyStripeSignature(payload, "t=1700000000,v1=deadbeef", secret) {
		t.Fatal("expected invalid Stripe signature to fail")
	}

	mac2 := hmac.New(sha256.New, []byte(secret))
	mac2.Write(payload)
	hexSig := hex.EncodeToString(mac2.Sum(nil))
	if !services.VerifyHMACSHA256(payload, hexSig, secret) {
		t.Fatal("expected valid HMAC-SHA256 signature")
	}
}

func TestBillingResolveRazorpayPlanIDAndCheckoutPayload(t *testing.T) {
	var capturedBody []byte
	var authUser string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		authUser, _, _ = r.BasicAuth()
		capturedBody, _ = io.ReadAll(r.Body)
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"id":"sub_rzp_live_123","short_url":"https://rzp.io/i/chk_live_123"}`))
	}))
	defer srv.Close()

	svc := services.NewBillingService(config.Config{
		RazorpayKeyID:             "rzp_live_test_key",
		RazorpayKeySecret:         "rzp_live_test_secret",
		RazorpayPlanProMonthly:    "plan_pro_mon_live",
		RazorpayPlanAgencyAnnual:  "plan_agency_ann_live",
		RazorpayPlanStarterMonthly: "plan_starter_mon_live",
	})
	svc.SetAPIBaseURL(srv.URL)

	if id, ok := svc.ResolveRazorpayPlanID(models.PlanAgency, "annual"); !ok || id != "plan_agency_ann_live" {
		t.Fatalf("expected agency annual plan ID, got %q ok=%v", id, ok)
	}
	if id, ok := svc.ResolveRazorpayPlanID(models.PlanPro, "annual"); ok || id != "luvioiq_pro_annual" {
		t.Fatalf("expected fallback slug when annual pro plan ID unset, got %q ok=%v", id, ok)
	}

	res, err := svc.CreateCheckout(context.Background(), "ws_123", models.CheckoutRequest{
		Plan:         models.PlanPro,
		BillingCycle: "monthly",
	})
	if err != nil {
		t.Fatalf("CreateCheckout error: %v", err)
	}
	if res.Mode != "live" || res.Provider != "razorpay" || res.SubscriptionID != "sub_rzp_live_123" || res.CheckoutURL != "https://rzp.io/i/chk_live_123" {
		t.Fatalf("unexpected checkout response: %+v", res)
	}
	if authUser != "rzp_live_test_key" {
		t.Fatalf("expected Basic Auth keyId rzp_live_test_key, got %q", authUser)
	}

	var sent struct {
		PlanID  string            `json:"plan_id"`
		StartAt int64             `json:"start_at"`
		Notes   map[string]string `json:"notes"`
	}
	if err := json.Unmarshal(capturedBody, &sent); err != nil {
		t.Fatalf("unexpected checkout body: %s", string(capturedBody))
	}
	if sent.PlanID != "plan_pro_mon_live" {
		t.Fatalf("expected plan_id plan_pro_mon_live, got %q", sent.PlanID)
	}
	if sent.StartAt <= 0 || sent.Notes["workspace_id"] != "ws_123" {
		t.Fatalf("expected 3-day trial start_at and workspace_id note, got %+v", sent)
	}
}
