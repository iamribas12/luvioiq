package services

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/showcraft/api/internal/config"
	"github.com/showcraft/api/internal/models"
)

type BillingService struct {
	cfg         config.Config
	client      *http.Client
	apiBaseURL  string
}

func NewBillingService(cfg config.Config) *BillingService {
	return &BillingService{
		cfg:        cfg,
		client:     &http.Client{Timeout: 10 * time.Second},
		apiBaseURL: "https://api.razorpay.com/v1",
	}
}

func (b *BillingService) SetAPIBaseURL(baseURL string) {
	if strings.TrimSpace(baseURL) != "" {
		b.apiBaseURL = strings.TrimSuffix(strings.TrimSpace(baseURL), "/")
	}
}

// ResolveRazorpayPlanID returns the configured Razorpay plan ID (`plan_...`) for the given plan and cycle,
// or a deterministic fallback slug when plan env vars are not yet set.
func (b *BillingService) ResolveRazorpayPlanID(plan models.PlanTier, cycle string) (string, bool) {
	annual := strings.EqualFold(strings.TrimSpace(cycle), "annual")
	var id string
	switch plan {
	case models.PlanAgency:
		if annual {
			id = b.cfg.RazorpayPlanAgencyAnnual
		} else {
			id = b.cfg.RazorpayPlanAgencyMonthly
		}
	case models.PlanFree:
		if annual {
			id = b.cfg.RazorpayPlanStarterAnnual
		} else {
			id = b.cfg.RazorpayPlanStarterMonthly
		}
	default:
		if annual {
			id = b.cfg.RazorpayPlanProAnnual
		} else {
			id = b.cfg.RazorpayPlanProMonthly
		}
	}
	id = strings.TrimSpace(id)
	if id != "" {
		return id, true
	}
	normCycle := "monthly"
	if annual {
		normCycle = "annual"
	}
	return fmt.Sprintf("luvioiq_%s_%s", plan, normCycle), false
}

func (b *BillingService) CreateCheckout(ctx context.Context, workspaceID string, req models.CheckoutRequest) (models.CheckoutResponse, error) {
	cycle := strings.ToLower(strings.TrimSpace(req.BillingCycle))
	if cycle != "annual" {
		cycle = "monthly"
	}
	return b.createRazorpaySubscription(ctx, workspaceID, req.Plan, cycle)
}

func (b *BillingService) createRazorpaySubscription(ctx context.Context, workspaceID string, plan models.PlanTier, cycle string) (models.CheckoutResponse, error) {
	planID, _ := b.ResolveRazorpayPlanID(plan, cycle)

	if b.cfg.RazorpayKeyID == "" || b.cfg.RazorpayKeySecret == "" {
		return models.CheckoutResponse{
			Provider:       "razorpay",
			SubscriptionID: fmt.Sprintf("sub_rzp_sandbox_%s_%s", plan, cycle),
			KeyID:          "rzp_test_sandbox",
			CheckoutURL:    fmt.Sprintf("https://rzp.io/i/sandbox?workspace=%s&plan=%s&cycle=%s&trial=3d&currency=USD", workspaceID, plan, cycle),
			Mode:           "sandbox",
		}, nil
	}

	totalCount := 120
	if cycle == "annual" {
		totalCount = 10
	}

	payload := map[string]any{
		"plan_id":         planID,
		"total_count":     totalCount,
		"customer_notify": 1,
		"start_at":        time.Now().UTC().Add(3 * 24 * time.Hour).Unix(),
		"notes": map[string]string{
			"workspace_id":  workspaceID,
			"plan_tier":     string(plan),
			"billing_cycle": cycle,
		},
	}
	body, _ := json.Marshal(payload)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, b.apiBaseURL+"/subscriptions", bytes.NewReader(body))
	if err != nil {
		return models.CheckoutResponse{}, err
	}
	req.SetBasicAuth(b.cfg.RazorpayKeyID, b.cfg.RazorpayKeySecret)
	req.Header.Set("Content-Type", "application/json")

	resp, err := b.client.Do(req)
	if err != nil {
		return models.CheckoutResponse{}, err
	}
	defer resp.Body.Close()

	var parsed struct {
		ID       string `json:"id"`
		ShortURL string `json:"short_url"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&parsed); err != nil || parsed.ID == "" {
		return models.CheckoutResponse{}, fmt.Errorf("razorpay subscription error: status %d", resp.StatusCode)
	}
	return models.CheckoutResponse{
		Provider:       "razorpay",
		SubscriptionID: parsed.ID,
		KeyID:          b.cfg.RazorpayKeyID,
		CheckoutURL:    parsed.ShortURL,
		Mode:           "live",
	}, nil
}

func (b *BillingService) CancelSubscription(ctx context.Context, subscriptionID string) error {
	if b.cfg.RazorpayKeyID == "" || b.cfg.RazorpayKeySecret == "" || strings.TrimSpace(subscriptionID) == "" {
		return nil
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, fmt.Sprintf("%s/subscriptions/%s/cancel", b.apiBaseURL, subscriptionID), strings.NewReader(`{"cancel_at_cycle_end":0}`))
	if err != nil {
		return err
	}
	req.SetBasicAuth(b.cfg.RazorpayKeyID, b.cfg.RazorpayKeySecret)
	req.Header.Set("Content-Type", "application/json")

	resp, err := b.client.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		return fmt.Errorf("razorpay cancel error: status %d", resp.StatusCode)
	}
	return nil
}
