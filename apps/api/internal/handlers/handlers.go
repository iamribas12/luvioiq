package handlers

import (
	"context"
	"encoding/json"
	"errors"
	"math"
	"mime"
	"net"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/showcraft/api/internal/cache"
	"github.com/showcraft/api/internal/config"
	"github.com/showcraft/api/internal/models"
	"github.com/showcraft/api/internal/services"
	"github.com/showcraft/api/internal/store"
)

const authCookieName = "luvioiq_token"

type Handler struct {
	cfg     config.Config
	store   store.Store
	r2      *services.R2Service
	billing *services.BillingService
	scripts *services.ScriptService
	email   *services.EmailService
	limiter *cache.RateLimiter
}

func New(cfg config.Config, st store.Store, r2 *services.R2Service, limiter *cache.RateLimiter) *Handler {
	return &Handler{
		cfg:     cfg,
		store:   st,
		r2:      r2,
		billing: services.NewBillingService(cfg),
		scripts: services.NewScriptService(cfg),
		email:   services.NewEmailService(cfg),
		limiter: limiter,
	}
}

func (h *Handler) Register(app *fiber.App) {
	app.Get("/health", h.Health)

	v1 := app.Group("/api/v1")
	if h.limiter != nil {
		v1.Use(h.limiter.Middleware())
	}

	v1.Get("/health", h.Health)
	v1.Post("/auth/register", h.AuthRegister)
	v1.Post("/auth/login", h.AuthLogin)
	v1.Post("/auth/demo", h.AuthDemo)
	v1.Post("/auth/logout", h.AuthLogout)
	v1.Post("/auth/forgot-password", h.AuthForgotPassword)
	v1.Post("/auth/reset-password", h.AuthResetPassword)

	v1.Get("/workspaces/me", h.RequireAuth, h.WorkspacesMe)
	v1.Post("/workspaces", h.RequireAuth, h.RequireActiveAccess, h.CreateWorkspace)
	v1.Patch("/workspaces/current", h.RequireAuth, h.UpdateCurrentWorkspace)
	v1.Post("/workspaces/custom-domain/verify", h.RequireAuth, h.RequirePlan(models.PlanAgency), h.VerifyCustomDomain)
	v1.Get("/workspaces/members", h.RequireAuth, h.ListWorkspaceMembers)
	v1.Post("/workspaces/members", h.RequireAuth, h.RequireActiveAccess, h.InviteWorkspaceMember)
	v1.Post("/workspaces/invites/accept", h.RequireAuth, h.AcceptWorkspaceInvite)
	v1.Delete("/workspaces/members/:memberId", h.RequireAuth, h.RemoveWorkspaceMember)

	v1.Get("/brand-kit", h.RequireAuth, h.GetBrandKit)
	v1.Put("/brand-kit", h.RequireAuth, h.RequireActiveAccess, h.SaveBrandKit)
	v1.Post("/brand-kit/scrape", h.RequireAuth, h.ScrapeBrandKit)
	v1.Post("/storage/presign", h.RequireAuth, h.RequireActiveAccess, h.PresignUpload)
	v1.Put("/storage/local", h.RequireAuth, h.UploadLocalMedia)

	// Studio 1: Testimonials
	v1.Get("/testimonials", h.RequireAuth, h.ListTestimonials)
	v1.Post("/testimonials/bulk", h.RequireAuth, h.RequireActiveAccess, h.BulkImportTestimonials)
	v1.Post("/testimonials/fetch-url", h.RequireAuth, h.FetchTestimonialFromURL)
	v1.Put("/testimonials/:id", h.RequireAuth, h.RequireActiveAccess, h.UpdateTestimonial)
	v1.Patch("/testimonials/:id/status", h.RequireAuth, h.UpdateTestimonialStatus)
	v1.Delete("/testimonials/:id", h.RequireAuth, h.DeleteTestimonial)

	// Studio 2: Social Studio
	v1.Get("/social", h.RequireAuth, h.ListSocialDecks)
	v1.Post("/social", h.RequireAuth, h.RequireActiveAccess, h.SaveSocialDeck)
	v1.Delete("/social/:id", h.RequireAuth, h.DeleteSocialDeck)
	v1.Get("/public/social/:id", h.PublicSocialDeck)

	// Studio 3: Product Tours
	v1.Get("/tours", h.RequireAuth, h.ListTours)
	v1.Post("/tours", h.RequireAuth, h.RequireActiveAccess, h.CreateTour)
	v1.Put("/tours/:id", h.RequireAuth, h.RequireActiveAccess, h.UpdateTour)
	v1.Delete("/tours/:id", h.RequireAuth, h.DeleteTour)
	v1.Get("/public/tours/:slug", h.PublicTour)

	// Studio 4: 3D & AR Showcases
	v1.Get("/3d", h.RequireAuth, h.ListShowcases3D)
	v1.Post("/3d", h.RequireAuth, h.RequireActiveAccess, h.CreateShowcase3D)
	v1.Put("/3d/:id", h.RequireAuth, h.RequireActiveAccess, h.UpdateShowcase3D)
	v1.Delete("/3d/:id", h.RequireAuth, h.DeleteShowcase3D)
	v1.Get("/public/3d/:slug", h.PublicShowcase3D)

	// Studio 5: Short-Form Video Studio
	v1.Get("/videos", h.RequireAuth, h.ListVideoProjects)
	v1.Post("/videos", h.RequireAuth, h.RequireActiveAccess, h.CreateVideoProject)
	v1.Put("/videos/:id", h.RequireAuth, h.RequireActiveAccess, h.UpdateVideoProject)
	v1.Delete("/videos/:id", h.RequireAuth, h.DeleteVideoProject)
	v1.Post("/videos/generate-script", h.RequireAuth, h.GenerateVideoScript)
	v1.Get("/public/videos/:id", h.PublicVideoProject)

	// Overview & Analytics & Billing
	v1.Get("/overview", h.RequireAuth, h.GetWorkspaceOverview)
	v1.Get("/analytics/summary", h.RequireAuth, h.GetAnalyticsSummary)
	v1.Get("/billing/usage", h.RequireAuth, h.GetBillingUsage)
	v1.Post("/billing/track-export", h.RequireAuth, h.RequireActiveAccess, h.TrackMonthlyExport)
	v1.Post("/billing/checkout", h.RequireAuth, h.CreateBillingCheckout)
	v1.Post("/billing/cancel", h.RequireAuth, h.CancelBillingSubscription)
	v1.Get("/billing/custom-domains", h.RequireAuth, h.RequirePlan(models.PlanAgency), h.AgencyCustomDomains)
	v1.Post("/webhooks/razorpay", h.RazorpayWebhook)

	// Public Collector, Analytics, Media & Embed routes
	v1.Post("/public/events", h.PublicRecordAnalyticsEvent)
	v1.Get("/public/workspaces/:workspaceSlug", h.PublicWorkspaceInfo)
	v1.Post("/public/testimonials/:workspaceSlug", h.PublicSubmitTestimonial)
	v1.Post("/public/storage/presign/:workspaceSlug", h.PublicPresignTestimonialMedia)
	v1.Put("/public/storage/local/:workspaceSlug", h.UploadLocalMedia)
	v1.Get("/public/media/*", h.ServeLocalMedia)
	v1.Get("/public/embeds/:slug", h.PublicEmbed)
}

func (h *Handler) extractToken(c *fiber.Ctx) string {
	if cookie := strings.TrimSpace(c.Cookies(authCookieName)); cookie != "" {
		return cookie
	}
	authHeader := strings.TrimSpace(c.Get("Authorization"))
	if strings.HasPrefix(strings.ToLower(authHeader), "bearer ") {
		return strings.TrimSpace(authHeader[7:])
	}
	return ""
}

func (h *Handler) setAuthCookie(c *fiber.Ctx, token string) {
	sameSite := "Lax"
	if h.cfg.CookieSecure {
		sameSite = "None"
	}
	c.Cookie(&fiber.Cookie{
		Name:     authCookieName,
		Value:    token,
		HTTPOnly: true,
		Secure:   h.cfg.CookieSecure,
		SameSite: sameSite,
		Path:     "/",
		Expires:  time.Now().UTC().Add(7 * 24 * time.Hour),
	})
}

func (h *Handler) RequireAuth(c *fiber.Ctx) error {
	tok := h.extractToken(c)
	if tok == "" {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"error": "authentication required"})
	}
	claims, err := services.ParseJWT(tok, h.cfg.JWTSecret)
	if err != nil {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"error": "invalid session token"})
	}

	activeWS := strings.Clone(claims.WorkspaceID)
	if wsHeader := strings.Clone(strings.TrimSpace(c.Get("X-Workspace-Id"))); wsHeader != "" && wsHeader != claims.WorkspaceID {
		if !h.store.CanAccessWorkspace(c.Context(), claims.UserID, wsHeader) {
			return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"error": "workspace access denied"})
		}
		activeWS = wsHeader
	} else if !h.store.CanAccessWorkspace(c.Context(), claims.UserID, activeWS) {
		workspaces, err := h.store.ListWorkspacesByOwner(c.Context(), claims.UserID)
		if err != nil || len(workspaces) == 0 {
			return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"error": "no accessible workspace"})
		}
		activeWS = workspaces[0].ID
	}

	c.Locals("userId", claims.UserID)
	c.Locals("workspaceId", activeWS)
	c.Locals("sessionId", claims.SessionID)
	return c.Next()
}

func (h *Handler) OptionalAuth(c *fiber.Ctx) error {
	tok := h.extractToken(c)
	if tok != "" {
		if claims, err := services.ParseJWT(tok, h.cfg.JWTSecret); err == nil {
			c.Locals("userId", claims.UserID)
			c.Locals("workspaceId", claims.WorkspaceID)
			c.Locals("sessionId", claims.SessionID)
		}
	}
	return c.Next()
}

func (h *Handler) activeWorkspaceID(c *fiber.Ctx) string {
	if id, ok := c.Locals("workspaceId").(string); ok && id != "" {
		return id
	}
	return store.DemoWorkspaceID
}

func (h *Handler) mediaURLForKey(key string) string {
	cleaned := strings.TrimPrefix(strings.TrimSpace(key), "/")
	if cleaned == "" {
		return ""
	}
	if h.r2 != nil && h.r2.IsConfigured() {
		return h.r2BaseURL() + "/" + cleaned
	}
	if h.cfg.MediaPublicURL != "" {
		return h.cfg.MediaPublicURL + "/" + cleaned
	}
	return "/api/v1/public/media/" + cleaned
}

func (h *Handler) resolveWorkspacePlan(ctx context.Context, workspaceID string) models.PlanTier {
	if h.limiter != nil {
		if cached, ok := h.limiter.GetCachedPlan(ctx, workspaceID); ok {
			return cached
		}
	}
	ws, err := h.store.GetWorkspaceByID(ctx, workspaceID)
	if err != nil {
		return models.PlanFree
	}
	if h.limiter != nil {
		h.limiter.SetCachedPlan(ctx, workspaceID, ws.PlanTier, 5*time.Minute)
	}
	return ws.PlanTier
}

// trialStatus computes the workspace's 3-day trial & paid subscription state.
func (h *Handler) trialStatus(ctx context.Context, workspaceID string) (trialActive bool, trialExpired bool, daysRemaining int, endsAt *time.Time) {
	if sub, err := h.store.GetSubscription(ctx, workspaceID); err == nil {
		if (sub.Status == "active" || sub.Status == "trialing") && time.Now().UTC().Before(sub.CurrentPeriodEnd) {
			return false, false, 0, nil
		}
	}
	ws, err := h.store.GetWorkspaceByID(ctx, workspaceID)
	if err != nil || ws.TrialEndsAt == nil {
		return false, false, 0, nil
	}
	endsAt = ws.TrialEndsAt
	now := time.Now().UTC()
	if now.After(*ws.TrialEndsAt) {
		return false, true, 0, endsAt
	}
	rem := int(math.Ceil(ws.TrialEndsAt.Sub(now).Hours() / 24.0))
	if rem < 1 {
		rem = 1
	}
	return true, false, rem, endsAt
}

// RequireActiveAccess blocks studio mutations if a workspace's 3-day free trial expired without a paid subscription.
func (h *Handler) RequireActiveAccess(c *fiber.Ctx) error {
	wsID := h.activeWorkspaceID(c)
	_, expired, _, _ := h.trialStatus(c.Context(), wsID)
	if expired {
		return c.Status(fiber.StatusPaymentRequired).JSON(fiber.Map{
			"error": "Your 3-day free trial has ended. Choose Starter, Pro, or Ultimate in Billing to continue creating.",
			"code":  "TRIAL_EXPIRED",
		})
	}
	return c.Next()
}

// RequirePlan checks the workspace's active plan tier in Redis/Postgres.
func (h *Handler) RequirePlan(minTier models.PlanTier) fiber.Handler {
	return func(c *fiber.Ctx) error {
		wsID := h.activeWorkspaceID(c)
		currentTier := h.resolveWorkspacePlan(c.Context(), wsID)
		if models.PlanRank(currentTier) < models.PlanRank(minTier) {
			return c.Status(fiber.StatusPaymentRequired).JSON(fiber.Map{
				"error":        "upgrade required",
				"currentPlan":  currentTier,
				"requiredPlan": minTier,
			})
		}
		return c.Next()
	}
}

func (h *Handler) r2BaseURL() string {
	if h.cfg.R2PublicURL != "" {
		return h.cfg.R2PublicURL
	}
	return "https://" + h.cfg.R2Bucket + ".r2.dev"
}

func (h *Handler) hydrateTestimonialMedia(t models.Testimonial) models.Testimonial {
	if t.VideoR2Key != "" {
		t.VideoURL = h.mediaURLForKey(t.VideoR2Key)
	}
	if t.AvatarR2Key != "" {
		t.AvatarURL = h.mediaURLForKey(t.AvatarR2Key)
	}
	return t
}

func (h *Handler) hydrateTourMedia(t models.ProductTour) models.ProductTour {
	for i := range t.Steps {
		if t.Steps[i].ImageR2Key != "" {
			t.Steps[i].ImageURL = h.mediaURLForKey(t.Steps[i].ImageR2Key)
		}
	}
	return t
}

func (h *Handler) hydrate3DMedia(sc models.Showcase3D) models.Showcase3D {
	if sc.ModelR2Key != "" {
		if strings.HasPrefix(sc.ModelR2Key, "/") || strings.HasPrefix(sc.ModelR2Key, "http") {
			sc.ModelURL = sc.ModelR2Key
		} else {
			sc.ModelURL = h.mediaURLForKey(sc.ModelR2Key)
		}
	}
	if sc.PosterR2Key != "" {
		if strings.HasPrefix(sc.PosterR2Key, "/") || strings.HasPrefix(sc.PosterR2Key, "http") {
			sc.PosterURL = sc.PosterR2Key
		} else {
			sc.PosterURL = h.mediaURLForKey(sc.PosterR2Key)
		}
	}
	return sc
}

func (h *Handler) Health(c *fiber.Ctx) error {
	cacheBackend := "memory"
	if h.limiter != nil {
		cacheBackend = h.limiter.BackendName()
	}
	return c.JSON(fiber.Map{
		"status":  "ok",
		"service": "luvioiq-api",
		"store":   h.store.BackendName(),
		"cache":   cacheBackend,
		"r2Ready": h.r2 != nil && h.r2.IsConfigured(),
		"time":    time.Now().UTC(),
	})
}

func (h *Handler) AuthRegister(c *fiber.Ctx) error {
	var req models.RegisterRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	if strings.TrimSpace(req.Email) == "" || len(req.Password) < 6 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "valid email and password (min 6 chars) required"})
	}
	if strings.TrimSpace(req.FullName) == "" {
		req.FullName = strings.Split(req.Email, "@")[0]
	}

	hash, err := services.HashPassword(req.Password)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "failed to hash password"})
	}
	user, ws, err := h.store.CreateUserWithWorkspace(c.Context(), req.Email, hash, req.FullName, req.WorkspaceName)
	if errors.Is(err, store.ErrAlreadyExists) {
		return c.Status(fiber.StatusConflict).JSON(fiber.Map{"error": "email already registered"})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	tok, sid, err := services.IssueJWT(user.ID, ws.ID, user.Email, h.cfg.JWTSecret)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "failed to issue session"})
	}
	if h.limiter != nil {
		h.limiter.SetSession(c.Context(), sid, user.ID, 7*24*time.Hour)
	}
	h.setAuthCookie(c, tok)

	return c.Status(fiber.StatusCreated).JSON(models.AuthResponse{
		User:       user,
		Workspace:  ws,
		Workspaces: []models.Workspace{ws},
	})
}

func (h *Handler) AuthLogin(c *fiber.Ctx) error {
	var req models.LoginRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	user, err := h.store.GetUserByEmail(c.Context(), req.Email)
	if errors.Is(err, store.ErrNotFound) || !services.VerifyPassword(user.PasswordHash, req.Password) {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"error": "invalid email or password"})
	}
	workspaces, err := h.store.ListWorkspacesByOwner(c.Context(), user.ID)
	if err != nil || len(workspaces) == 0 {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "no workspace found"})
	}

	tok, sid, err := services.IssueJWT(user.ID, workspaces[0].ID, user.Email, h.cfg.JWTSecret)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "failed to issue session"})
	}
	if h.limiter != nil {
		h.limiter.SetSession(c.Context(), sid, user.ID, 7*24*time.Hour)
	}
	h.setAuthCookie(c, tok)

	return c.JSON(models.AuthResponse{
		User:       user,
		Workspace:  workspaces[0],
		Workspaces: workspaces,
	})
}

func (h *Handler) AuthForgotPassword(c *fiber.Ctx) error {
	var req models.ForgotPasswordRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	email := strings.TrimSpace(req.Email)
	if !strings.Contains(email, "@") {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "valid email is required"})
	}

	plainToken, tokenHash, err := services.GenerateOpaqueToken()
	if err == nil {
		if _, err := h.store.CreatePasswordResetToken(c.Context(), email, tokenHash, time.Now().UTC().Add(30*time.Minute)); err == nil {
			resetURL := h.cfg.AppURL + "/reset-password?token=" + url.QueryEscape(plainToken)
			_ = h.email.SendPasswordReset(c.Context(), email, resetURL)
			if h.cfg.AppEnv != "production" {
				return c.JSON(fiber.Map{
					"sent":          true,
					"message":       "If an account exists for that email address, reset instructions have been sent.",
					"devResetToken": plainToken,
				})
			}
		}
	}

	return c.JSON(fiber.Map{
		"sent":    true,
		"message": "If an account exists for that email address, reset instructions have been sent.",
	})
}

func (h *Handler) AuthResetPassword(c *fiber.Ctx) error {
	var req models.ResetPasswordRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	if strings.TrimSpace(req.Token) == "" || len(req.NewPassword) < 6 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "reset token and password (min 6 chars) are required"})
	}
	hash, err := services.HashPassword(req.NewPassword)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "failed to hash password"})
	}
	err = h.store.ConsumePasswordResetToken(c.Context(), services.HashOpaqueToken(strings.TrimSpace(req.Token)), hash)
	if errors.Is(err, store.ErrNotFound) {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "reset link is invalid or has expired"})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"reset": true})
}

func (h *Handler) ListSocialDecks(c *fiber.Ctx) error {
	items, err := h.store.ListSocialDecks(c.Context(), h.activeWorkspaceID(c))
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"items": items})
}

func (h *Handler) SaveSocialDeck(c *fiber.Ctx) error {
	wsID := h.activeWorkspaceID(c)
	var deck models.SocialDeck
	if err := c.BodyParser(&deck); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	if strings.TrimSpace(deck.Title) == "" {
		deck.Title = "Social Deck"
	}

	limits := models.LimitsForPlan(h.resolveWorkspacePlan(c.Context(), wsID))
	periodYM := time.Now().UTC().Format("2006-01")
	if deck.ID == "" && limits.MaxCarouselsMonth >= 0 {
		used, _ := h.store.GetMonthlyUsage(c.Context(), wsID, "carousel", periodYM)
		if used >= limits.MaxCarouselsMonth {
			return c.Status(fiber.StatusPaymentRequired).JSON(fiber.Map{
				"error": "monthly social carousel quota reached for current plan",
				"limit": limits.MaxCarouselsMonth,
			})
		}
	}

	isNew := deck.ID == ""
	deck.WorkspaceID = wsID
	saved, err := h.store.SaveSocialDeck(c.Context(), deck)
	if errors.Is(err, store.ErrNotFound) {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "social deck not found"})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	if isNew {
		_, _ = h.store.IncrementMonthlyUsage(c.Context(), wsID, "carousel", periodYM)
	}
	return c.JSON(saved)
}

func (h *Handler) DeleteSocialDeck(c *fiber.Ctx) error {
	err := h.store.DeleteSocialDeck(c.Context(), h.activeWorkspaceID(c), c.Params("id"))
	if errors.Is(err, store.ErrNotFound) {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "social deck not found"})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.SendStatus(fiber.StatusNoContent)
}

func (h *Handler) AuthDemo(c *fiber.Ctx) error {
	user, err := h.store.GetUserByID(c.Context(), store.DemoUserID)
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "demo user unavailable"})
	}
	workspaces, err := h.store.ListWorkspacesByOwner(c.Context(), user.ID)
	if err != nil || len(workspaces) == 0 {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "demo workspace unavailable"})
	}

	tok, sid, err := services.IssueJWT(user.ID, workspaces[0].ID, user.Email, h.cfg.JWTSecret)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "failed to issue session"})
	}
	if h.limiter != nil {
		h.limiter.SetSession(c.Context(), sid, user.ID, 7*24*time.Hour)
	}
	h.setAuthCookie(c, tok)

	return c.JSON(models.AuthResponse{
		User:       user,
		Workspace:  workspaces[0],
		Workspaces: workspaces,
	})
}

func (h *Handler) AuthLogout(c *fiber.Ctx) error {
	if tok := h.extractToken(c); tok != "" {
		if claims, err := services.ParseJWT(tok, h.cfg.JWTSecret); err == nil && h.limiter != nil {
			h.limiter.DeleteSession(c.Context(), claims.SessionID)
		}
	}
	sameSite := "Lax"
	if h.cfg.CookieSecure {
		sameSite = "None"
	}
	c.Cookie(&fiber.Cookie{
		Name:     authCookieName,
		Value:    "",
		HTTPOnly: true,
		Secure:   h.cfg.CookieSecure,
		SameSite: sameSite,
		Expires:  time.Now().UTC().Add(-1 * time.Hour),
		Path:     "/",
	})
	return c.JSON(fiber.Map{"loggedOut": true})
}

func (h *Handler) WorkspacesMe(c *fiber.Ctx) error {
	userID, _ := c.Locals("userId").(string)
	user, err := h.store.GetUserByID(c.Context(), userID)
	if err != nil {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"error": "user not found"})
	}
	workspaces, err := h.store.ListWorkspacesByOwner(c.Context(), userID)
	if err != nil || len(workspaces) == 0 {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "no workspaces"})
	}
	activeID := h.activeWorkspaceID(c)
	active := workspaces[0]
	for _, ws := range workspaces {
		if ws.ID == activeID {
			active = ws
			break
		}
	}
	return c.JSON(models.AuthResponse{
		User:       user,
		Workspace:  active,
		Workspaces: workspaces,
	})
}

func (h *Handler) CreateWorkspace(c *fiber.Ctx) error {
	userID, _ := c.Locals("userId").(string)
	var req models.CreateWorkspaceRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	if strings.TrimSpace(req.Name) == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "workspace name is required"})
	}

	wsID := h.activeWorkspaceID(c)
	limits := models.LimitsForPlan(h.resolveWorkspacePlan(c.Context(), wsID))
	if limits.MaxWorkspaces >= 0 {
		existing, _ := h.store.ListWorkspacesByOwner(c.Context(), userID)
		ownedCount := 0
		for _, w := range existing {
			if w.OwnerID == userID {
				ownedCount++
			}
		}
		if ownedCount >= limits.MaxWorkspaces {
			return c.Status(fiber.StatusPaymentRequired).JSON(fiber.Map{
				"error": "workspace limit reached for current plan",
				"limit": limits.MaxWorkspaces,
			})
		}
	}

	ws, err := h.store.CreateWorkspace(c.Context(), userID, req.Name)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.Status(fiber.StatusCreated).JSON(ws)
}

func (h *Handler) UpdateCurrentWorkspace(c *fiber.Ctx) error {
	wsID := h.activeWorkspaceID(c)
	var req models.UpdateWorkspaceRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	if strings.TrimSpace(req.CustomDomain) != "" {
		limits := models.LimitsForPlan(h.resolveWorkspacePlan(c.Context(), wsID))
		if !limits.CustomDomains {
			return c.Status(fiber.StatusPaymentRequired).JSON(fiber.Map{
				"error":        "custom domains require Ultimate plan",
				"requiredPlan": models.PlanAgency,
			})
		}
	}
	updated, err := h.store.UpdateWorkspace(c.Context(), wsID, req)
	if errors.Is(err, store.ErrNotFound) {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "workspace not found"})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(updated)
}

func (h *Handler) ListWorkspaceMembers(c *fiber.Ctx) error {
	items, err := h.store.ListWorkspaceMembers(c.Context(), h.activeWorkspaceID(c))
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"items": items})
}

func (h *Handler) InviteWorkspaceMember(c *fiber.Ctx) error {
	wsID := h.activeWorkspaceID(c)
	userID, _ := c.Locals("userId").(string)
	var req models.InviteMemberRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	email := strings.TrimSpace(req.Email)
	if !strings.Contains(email, "@") {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "valid email is required"})
	}

	limits := models.LimitsForPlan(h.resolveWorkspacePlan(c.Context(), wsID))
	if limits.MaxSeats >= 0 {
		members, _ := h.store.ListWorkspaceMembers(c.Context(), wsID)
		if len(members) >= limits.MaxSeats {
			return c.Status(fiber.StatusPaymentRequired).JSON(fiber.Map{
				"error": "team seat limit reached for current plan",
				"limit": limits.MaxSeats,
			})
		}
	}

	member, err := h.store.AddWorkspaceMember(c.Context(), wsID, email, req.Role)
	if errors.Is(err, store.ErrAlreadyExists) {
		return c.Status(fiber.StatusConflict).JSON(fiber.Map{"error": "member already in workspace"})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	ws, _ := h.store.GetWorkspaceByID(c.Context(), wsID)
	inviter, _ := h.store.GetUserByID(c.Context(), userID)
	inviteURL := h.cfg.AppURL + "/signup"
	if member.InviteToken != "" {
		inviteURL = h.cfg.AppURL + "/invite/" + member.InviteToken
	}
	_ = h.email.SendWorkspaceInvite(c.Context(), email, ws.Name, inviter.FullName, inviteURL)
	resp := fiber.Map{
		"id":          member.ID,
		"workspaceId": member.WorkspaceID,
		"userId":      member.UserID,
		"email":       member.Email,
		"role":        member.Role,
		"status":      member.Status,
		"invitedAt":   member.InvitedAt,
	}
	if h.cfg.AppEnv != "production" && member.InviteToken != "" {
		resp["devInviteToken"] = member.InviteToken
		resp["inviteUrl"] = inviteURL
	}
	return c.Status(fiber.StatusCreated).JSON(resp)
}

func (h *Handler) AcceptWorkspaceInvite(c *fiber.Ctx) error {
	userID, _ := c.Locals("userId").(string)
	var req models.AcceptInviteRequest
	if err := c.BodyParser(&req); err != nil || strings.TrimSpace(req.Token) == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invite token is required"})
	}
	user, err := h.store.GetUserByID(c.Context(), userID)
	if err != nil {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"error": "user not found"})
	}
	ws, err := h.store.AcceptWorkspaceInvite(c.Context(), user.ID, user.Email, req.Token)
	if errors.Is(err, store.ErrNotFound) {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "invite token invalid or already accepted"})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"accepted": true, "workspace": ws})
}

func (h *Handler) VerifyCustomDomain(c *fiber.Ctx) error {
	wsID := h.activeWorkspaceID(c)
	ws, err := h.store.GetWorkspaceByID(c.Context(), wsID)
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "workspace not found"})
	}
	domain := strings.TrimSpace(strings.ToLower(ws.CustomDomain))
	if domain == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "save a custom domain first"})
	}
	cname, lookupErr := net.LookupCNAME(domain)
	verified := false
	if lookupErr == nil {
		clean := strings.TrimSuffix(strings.ToLower(cname), ".")
		if strings.HasSuffix(clean, "luvioiq.com") || strings.HasSuffix(clean, "luvioiq.pages.dev") {
			verified = true
		}
	}
	if h.cfg.AppEnv != "production" && (strings.HasSuffix(domain, ".test") || strings.HasSuffix(domain, ".example")) {
		verified = true
	}
	updated, err := h.store.UpdateWorkspace(c.Context(), wsID, models.UpdateWorkspaceRequest{
		CustomDomain:   domain,
		DomainVerified: &verified,
	})
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{
		"domain":         updated.CustomDomain,
		"domainVerified": updated.DomainVerified,
		"expectedTarget": "cname.luvioiq.com",
		"cnameDetected":  cname,
	})
}

func (h *Handler) RemoveWorkspaceMember(c *fiber.Ctx) error {
	err := h.store.DeleteWorkspaceMember(c.Context(), h.activeWorkspaceID(c), c.Params("memberId"))
	if errors.Is(err, store.ErrNotFound) {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "member not found"})
	}
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
	return c.SendStatus(fiber.StatusNoContent)
}

func (h *Handler) GetBrandKit(c *fiber.Ctx) error {
	kit, err := h.store.GetBrandKit(c.Context(), h.activeWorkspaceID(c))
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(kit)
}

func (h *Handler) SaveBrandKit(c *fiber.Ctx) error {
	var kit models.BrandKit
	if err := c.BodyParser(&kit); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	saved, err := h.store.SaveBrandKit(c.Context(), h.activeWorkspaceID(c), kit)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(saved)
}

func (h *Handler) ScrapeBrandKit(c *fiber.Ctx) error {
	var req models.ScrapeBrandRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	kit, err := services.ScrapeBrandKit(c.Context(), req.URL)
	if err != nil {
		status := fiber.StatusBadGateway
		if errors.Is(err, services.ErrInvalidURL) {
			status = fiber.StatusBadRequest
		}
		return c.Status(status).JSON(fiber.Map{"error": err.Error()})
	}
	saved, err := h.store.SaveBrandKit(c.Context(), h.activeWorkspaceID(c), kit)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(saved)
}

// --- Studio 1: Testimonials ---

func (h *Handler) ListTestimonials(c *fiber.Ctx) error {
	status := strings.TrimSpace(c.Query("status"))
	if status != "" && status != "pending" && status != "approved" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid status filter"})
	}
	items, err := h.store.ListTestimonials(c.Context(), h.activeWorkspaceID(c), status)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	for i := range items {
		items[i] = h.hydrateTestimonialMedia(items[i])
	}
	return c.JSON(fiber.Map{"items": items})
}

func (h *Handler) PublicWorkspaceInfo(c *fiber.Ctx) error {
	ws, err := h.store.GetWorkspaceBySlug(c.Context(), c.Params("workspaceSlug"))
	if errors.Is(err, store.ErrNotFound) {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "workspace not found"})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	kit, err := h.store.GetBrandKit(c.Context(), ws.ID)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{
		"workspace": ws,
		"brandKit":  kit,
	})
}

func (h *Handler) PublicSubmitTestimonial(c *fiber.Ctx) error {
	ws, err := h.store.GetWorkspaceBySlug(c.Context(), c.Params("workspaceSlug"))
	if errors.Is(err, store.ErrNotFound) {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "workspace not found"})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	limits := models.LimitsForPlan(h.resolveWorkspacePlan(c.Context(), ws.ID))
	if limits.MaxTestimonials >= 0 {
		existing, _ := h.store.ListTestimonials(c.Context(), ws.ID, "")
		if len(existing) >= limits.MaxTestimonials {
			return c.Status(fiber.StatusPaymentRequired).JSON(fiber.Map{
				"error": "testimonial quota reached for current plan",
				"limit": limits.MaxTestimonials,
			})
		}
	}

	var req struct {
		AuthorName    string `json:"authorName"`
		AuthorRole    string `json:"authorRole"`
		AuthorCompany string `json:"authorCompany"`
		Rating        int    `json:"rating"`
		Content       string `json:"content"`
		VideoR2Key    string `json:"videoR2Key"`
		AvatarR2Key   string `json:"avatarR2Key"`
	}
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	if strings.TrimSpace(req.AuthorName) == "" || (strings.TrimSpace(req.Content) == "" && strings.TrimSpace(req.VideoR2Key) == "") {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "authorName and either content or videoR2Key are required"})
	}

	created, err := h.store.CreateTestimonial(c.Context(), models.Testimonial{
		WorkspaceID:   ws.ID,
		AuthorName:    strings.TrimSpace(req.AuthorName),
		AuthorRole:    strings.TrimSpace(req.AuthorRole),
		AuthorCompany: strings.TrimSpace(req.AuthorCompany),
		Rating:        req.Rating,
		Content:       strings.TrimSpace(req.Content),
		VideoR2Key:    strings.TrimSpace(req.VideoR2Key),
		AvatarR2Key:   strings.TrimSpace(req.AvatarR2Key),
		Status:        models.TestimonialPending,
	})
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.Status(fiber.StatusCreated).JSON(h.hydrateTestimonialMedia(created))
}

func (h *Handler) BulkImportTestimonials(c *fiber.Ctx) error {
	wsID := h.activeWorkspaceID(c)
	var body struct {
		Items []struct {
			AuthorName    string                   `json:"authorName"`
			AuthorRole    string                   `json:"authorRole"`
			AuthorCompany string                   `json:"authorCompany"`
			Rating        int                      `json:"rating"`
			Content       string                   `json:"content"`
			Status        models.TestimonialStatus `json:"status"`
		} `json:"items"`
	}
	if err := c.BodyParser(&body); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	if len(body.Items) == 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "at least one item is required"})
	}

	limits := models.LimitsForPlan(h.resolveWorkspacePlan(c.Context(), wsID))
	if limits.MaxCsvImportRows >= 0 && len(body.Items) > limits.MaxCsvImportRows {
		return c.Status(fiber.StatusPaymentRequired).JSON(fiber.Map{
			"error": "CSV batch size exceeds Starter 50-row limit",
			"limit": limits.MaxCsvImportRows,
		})
	}
	existingCount := 0
	if limits.MaxTestimonials >= 0 {
		existing, _ := h.store.ListTestimonials(c.Context(), wsID, "")
		existingCount = len(existing)
		if existingCount >= limits.MaxTestimonials {
			return c.Status(fiber.StatusPaymentRequired).JSON(fiber.Map{
				"error": "testimonial quota reached for current plan",
				"limit": limits.MaxTestimonials,
			})
		}
	}

	var created []models.Testimonial
	for _, item := range body.Items {
		if strings.TrimSpace(item.AuthorName) == "" || strings.TrimSpace(item.Content) == "" {
			continue
		}
		if limits.MaxTestimonials >= 0 && existingCount+len(created) >= limits.MaxTestimonials {
			break
		}
		status := item.Status
		if status != models.TestimonialApproved && status != models.TestimonialPending {
			status = models.TestimonialApproved
		}
		t, err := h.store.CreateTestimonial(c.Context(), models.Testimonial{
			WorkspaceID:   wsID,
			AuthorName:    strings.TrimSpace(item.AuthorName),
			AuthorRole:    strings.TrimSpace(item.AuthorRole),
			AuthorCompany: strings.TrimSpace(item.AuthorCompany),
			Rating:        item.Rating,
			Content:       strings.TrimSpace(item.Content),
			Status:        status,
		})
		if err == nil {
			created = append(created, h.hydrateTestimonialMedia(t))
		}
	}

	return c.Status(fiber.StatusCreated).JSON(fiber.Map{
		"items": created,
		"count": len(created),
	})
}

func (h *Handler) UpdateTestimonialStatus(c *fiber.Ctx) error {
	var body struct {
		Status models.TestimonialStatus `json:"status"`
	}
	if err := c.BodyParser(&body); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	if body.Status != models.TestimonialPending && body.Status != models.TestimonialApproved {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "status must be 'pending' or 'approved'"})
	}
	updated, err := h.store.UpdateTestimonialStatus(c.Context(), h.activeWorkspaceID(c), c.Params("id"), body.Status)
	if errors.Is(err, store.ErrNotFound) {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "testimonial not found"})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(h.hydrateTestimonialMedia(updated))
}

func (h *Handler) UpdateTestimonial(c *fiber.Ctx) error {
	var body struct {
		AuthorName    string `json:"authorName"`
		AuthorRole    string `json:"authorRole"`
		AuthorCompany string `json:"authorCompany"`
		Rating        int    `json:"rating"`
		Content       string `json:"content"`
	}
	if err := c.BodyParser(&body); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	updated, err := h.store.UpdateTestimonial(c.Context(), h.activeWorkspaceID(c), c.Params("id"), models.Testimonial{
		AuthorName:    body.AuthorName,
		AuthorRole:    body.AuthorRole,
		AuthorCompany: body.AuthorCompany,
		Rating:        body.Rating,
		Content:       body.Content,
	})
	if errors.Is(err, store.ErrNotFound) {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "testimonial not found"})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(h.hydrateTestimonialMedia(updated))
}

func (h *Handler) FetchTestimonialFromURL(c *fiber.Ctx) error {
	var req struct {
		URL string `json:"url"`
	}
	if err := c.BodyParser(&req); err != nil || strings.TrimSpace(req.URL) == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "valid review URL is required"})
	}
	fetched, err := services.FetchReviewMetadata(c.Context(), req.URL)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "could not fetch review metadata from URL"})
	}
	return c.JSON(fetched)
}

func (h *Handler) DeleteTestimonial(c *fiber.Ctx) error {
	err := h.store.DeleteTestimonial(c.Context(), h.activeWorkspaceID(c), c.Params("id"))
	if errors.Is(err, store.ErrNotFound) {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "testimonial not found"})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.SendStatus(fiber.StatusNoContent)
}

// --- Studio 3: Product Tours ---

func (h *Handler) ListTours(c *fiber.Ctx) error {
	items, err := h.store.ListTours(c.Context(), h.activeWorkspaceID(c))
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	for i := range items {
		items[i] = h.hydrateTourMedia(items[i])
	}
	return c.JSON(fiber.Map{"items": items})
}

func (h *Handler) CreateTour(c *fiber.Ctx) error {
	wsID := h.activeWorkspaceID(c)
	limits := models.LimitsForPlan(h.resolveWorkspacePlan(c.Context(), wsID))
	if limits.MaxTours >= 0 {
		existing, _ := h.store.ListTours(c.Context(), wsID)
		if len(existing) >= limits.MaxTours {
			return c.Status(fiber.StatusPaymentRequired).JSON(fiber.Map{
				"error": "product tour limit reached for current plan",
				"limit": limits.MaxTours,
			})
		}
	}

	var req models.ProductTour
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	if strings.TrimSpace(req.Title) == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "title is required"})
	}
	if req.FrameStyle != "" && !models.ValidFrameStyle(req.FrameStyle) {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid frame_style"})
	}
	req.WorkspaceID = wsID
	created, err := h.store.CreateTour(c.Context(), req)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.Status(fiber.StatusCreated).JSON(h.hydrateTourMedia(created))
}

func (h *Handler) UpdateTour(c *fiber.Ctx) error {
	var req models.ProductTour
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	if req.FrameStyle != "" && !models.ValidFrameStyle(req.FrameStyle) {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid frame_style"})
	}
	updated, err := h.store.UpdateTour(c.Context(), h.activeWorkspaceID(c), c.Params("id"), req)
	if errors.Is(err, store.ErrNotFound) {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "product tour not found"})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(h.hydrateTourMedia(updated))
}

func (h *Handler) PublicTour(c *fiber.Ctx) error {
	tour, err := h.store.GetTourByIDOrSlug(c.Context(), c.Params("slug"))
	if errors.Is(err, store.ErrNotFound) {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "product tour not found"})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	kit, _ := h.store.GetBrandKit(c.Context(), tour.WorkspaceID)
	plan := h.resolveWorkspacePlan(c.Context(), tour.WorkspaceID)
	hydrated := h.hydrateTourMedia(tour)
	return c.JSON(models.EmbedPayload{
		Tour:          &hydrated,
		BrandKit:      kit,
		PlanTier:      plan,
		ShowPoweredBy: !models.LimitsForPlan(plan).CanRemoveBadge,
	})
}

func (h *Handler) DeleteTour(c *fiber.Ctx) error {
	err := h.store.DeleteTour(c.Context(), h.activeWorkspaceID(c), c.Params("id"))
	if errors.Is(err, store.ErrNotFound) {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "product tour not found"})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.SendStatus(fiber.StatusNoContent)
}

// --- Studio 4: 3D & AR Showcases ---

func (h *Handler) ListShowcases3D(c *fiber.Ctx) error {
	items, err := h.store.ListShowcases3D(c.Context(), h.activeWorkspaceID(c))
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	for i := range items {
		items[i] = h.hydrate3DMedia(items[i])
	}
	return c.JSON(fiber.Map{"items": items})
}

func (h *Handler) CreateShowcase3D(c *fiber.Ctx) error {
	wsID := h.activeWorkspaceID(c)
	limits := models.LimitsForPlan(h.resolveWorkspacePlan(c.Context(), wsID))
	if limits.Max3DModels >= 0 {
		existing, _ := h.store.ListShowcases3D(c.Context(), wsID)
		if len(existing) >= limits.Max3DModels {
			return c.Status(fiber.StatusPaymentRequired).JSON(fiber.Map{
				"error": "3D showcase limit reached for current plan",
				"limit": limits.Max3DModels,
			})
		}
	}

	var req models.Showcase3D
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	if strings.TrimSpace(req.Title) == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "title is required"})
	}
	if req.Variant != "" && !models.Valid3DVariant(req.Variant) {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid variant"})
	}
	if limits.MaxSwatchesPerModel >= 0 && len(req.ColorSwatches) > limits.MaxSwatchesPerModel {
		return c.Status(fiber.StatusPaymentRequired).JSON(fiber.Map{
			"error": "color swatch limit reached for current plan",
			"limit": limits.MaxSwatchesPerModel,
		})
	}
	req.WorkspaceID = wsID
	created, err := h.store.CreateShowcase3D(c.Context(), req)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.Status(fiber.StatusCreated).JSON(h.hydrate3DMedia(created))
}

func (h *Handler) UpdateShowcase3D(c *fiber.Ctx) error {
	wsID := h.activeWorkspaceID(c)
	var req models.Showcase3D
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	if req.Variant != "" && !models.Valid3DVariant(req.Variant) {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid variant"})
	}
	limits := models.LimitsForPlan(h.resolveWorkspacePlan(c.Context(), wsID))
	if limits.MaxSwatchesPerModel >= 0 && len(req.ColorSwatches) > limits.MaxSwatchesPerModel {
		return c.Status(fiber.StatusPaymentRequired).JSON(fiber.Map{
			"error": "color swatch limit reached for current plan",
			"limit": limits.MaxSwatchesPerModel,
		})
	}
	updated, err := h.store.UpdateShowcase3D(c.Context(), wsID, c.Params("id"), req)
	if errors.Is(err, store.ErrNotFound) {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "3D showcase not found"})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(h.hydrate3DMedia(updated))
}

func (h *Handler) DeleteShowcase3D(c *fiber.Ctx) error {
	err := h.store.DeleteShowcase3D(c.Context(), h.activeWorkspaceID(c), c.Params("id"))
	if errors.Is(err, store.ErrNotFound) {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "3D showcase not found"})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.SendStatus(fiber.StatusNoContent)
}

func (h *Handler) PublicShowcase3D(c *fiber.Ctx) error {
	sc, err := h.store.GetShowcase3DByIDOrSlug(c.Context(), c.Params("slug"))
	if errors.Is(err, store.ErrNotFound) {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "3D showcase not found"})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	kit, _ := h.store.GetBrandKit(c.Context(), sc.WorkspaceID)
	plan := h.resolveWorkspacePlan(c.Context(), sc.WorkspaceID)
	hydrated := h.hydrate3DMedia(sc)
	return c.JSON(models.EmbedPayload{
		Showcase3D:    &hydrated,
		BrandKit:      kit,
		PlanTier:      plan,
		ShowPoweredBy: !models.LimitsForPlan(plan).CanRemoveBadge,
	})
}

// --- Billing & Webhooks ---

func (h *Handler) GetBillingUsage(c *fiber.Ctx) error {
	wsID := h.activeWorkspaceID(c)
	userID, _ := c.Locals("userId").(string)
	plan := h.resolveWorkspacePlan(c.Context(), wsID)
	limits := models.LimitsForPlan(plan)
	periodYM := time.Now().UTC().Format("2006-01")

	testimonials, _ := h.store.ListTestimonials(c.Context(), wsID, "")
	tours, _ := h.store.ListTours(c.Context(), wsID)
	models3D, _ := h.store.ListShowcases3D(c.Context(), wsID)
	members, _ := h.store.ListWorkspaceMembers(c.Context(), wsID)
	carouselsUsed, _ := h.store.GetMonthlyUsage(c.Context(), wsID, "carousel", periodYM)
	gifExportsUsed, _ := h.store.GetMonthlyUsage(c.Context(), wsID, "gif", periodYM)
	videoExportsUsed, _ := h.store.GetMonthlyUsage(c.Context(), wsID, "video", periodYM)
	workspacesOwned := 1
	if userID != "" {
		if allWS, err := h.store.ListWorkspacesByOwner(c.Context(), userID); err == nil {
			owned := 0
			for _, w := range allWS {
				if w.OwnerID == userID {
					owned++
				}
			}
			if owned > 0 {
				workspacesOwned = owned
			}
		}
	}

	trialActive, trialExpired, trialDays, trialEnds := h.trialStatus(c.Context(), wsID)
	usage := models.BillingUsage{
		PlanTier:           plan,
		Limits:             limits,
		TrialEndsAt:        trialEnds,
		TrialActive:        trialActive,
		TrialExpired:       trialExpired,
		TrialDaysRemaining: trialDays,
		Testimonials:       len(testimonials),
		CarouselsUsed:      carouselsUsed,
		ProductTours:       len(tours),
		Models3D:           len(models3D),
		GifExportsUsed:     gifExportsUsed,
		VideoExportsUsed:   videoExportsUsed,
		WorkspacesOwned:    workspacesOwned,
		MembersCount:       len(members),
	}
	if sub, err := h.store.GetSubscription(c.Context(), wsID); err == nil {
		usage.Subscription = &sub
	}
	return c.JSON(usage)
}

func (h *Handler) TrackMonthlyExport(c *fiber.Ctx) error {
	wsID := h.activeWorkspaceID(c)
	var req models.TrackUsageRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	ev := strings.ToLower(strings.TrimSpace(req.EventType))
	if ev != "carousel" && ev != "gif" && ev != "video" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "eventType must be 'carousel', 'gif', or 'video'"})
	}
	limits := models.LimitsForPlan(h.resolveWorkspacePlan(c.Context(), wsID))
	periodYM := time.Now().UTC().Format("2006-01")
	current, _ := h.store.GetMonthlyUsage(c.Context(), wsID, ev, periodYM)

	limit := -1
	if ev == "carousel" {
		limit = limits.MaxCarouselsMonth
	} else if ev == "gif" {
		limit = limits.MaxGifExportsMonth
	} else if ev == "video" {
		limit = limits.MaxVideoExportsMonth
	}
	if limit >= 0 && current >= limit {
		return c.Status(fiber.StatusPaymentRequired).JSON(fiber.Map{
			"error": ev + " export limit reached for current billing month",
			"limit": limit,
		})
	}
	next, err := h.store.IncrementMonthlyUsage(c.Context(), wsID, ev, periodYM)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"eventType": ev, "count": next, "limit": limit})
}

func (h *Handler) CreateBillingCheckout(c *fiber.Ctx) error {
	var req models.CheckoutRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	if req.Plan != models.PlanFree && req.Plan != models.PlanPro && req.Plan != models.PlanAgency {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "plan must be 'free', 'pro', or 'agency'"})
	}
	cycle := strings.ToLower(strings.TrimSpace(req.BillingCycle))
	if cycle == "" {
		cycle = "monthly"
	}
	if cycle != "monthly" && cycle != "annual" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "billingCycle must be 'monthly' or 'annual'"})
	}
	req.BillingCycle = cycle
	currency := strings.ToUpper(strings.TrimSpace(req.Currency))
	if currency == "" {
		currency = "USD"
	}
	if currency != "USD" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "currency must be 'USD'"})
	}
	req.Currency = currency

	wsID := h.activeWorkspaceID(c)
	resp, err := h.billing.CreateCheckout(c.Context(), wsID, req)
	if err != nil {
		return c.Status(fiber.StatusBadGateway).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(resp)
}

func (h *Handler) CancelBillingSubscription(c *fiber.Ctx) error {
	wsID := h.activeWorkspaceID(c)
	sub, err := h.store.GetSubscription(c.Context(), wsID)
	if err == nil && sub.ProviderSubID != "" {
		if cancelErr := h.billing.CancelSubscription(c.Context(), sub.ProviderSubID); cancelErr != nil {
			return c.Status(fiber.StatusBadGateway).JSON(fiber.Map{"error": cancelErr.Error()})
		}
		_, _ = h.store.UpsertSubscriptionAndPlan(c.Context(), wsID, sub.Provider, sub.ProviderSubID, models.PlanFree, "canceled", time.Now().UTC())
	} else {
		_, _ = h.store.UpsertSubscriptionAndPlan(c.Context(), wsID, "razorpay", "", models.PlanFree, "canceled", time.Now().UTC())
	}
	if h.limiter != nil {
		h.limiter.InvalidatePlanCache(c.Context(), wsID)
	}
	return c.JSON(fiber.Map{"canceled": true, "planTier": models.PlanFree})
}

func (h *Handler) AgencyCustomDomains(c *fiber.Ctx) error {
	ws, err := h.store.GetWorkspaceByID(c.Context(), h.activeWorkspaceID(c))
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "workspace not found"})
	}
	domains := []string{}
	if ws.CustomDomain != "" {
		domains = append(domains, ws.CustomDomain)
	}
	return c.JSON(fiber.Map{"domains": domains, "enabled": true})
}

func normalizeWebhookPlan(raw string) models.PlanTier {
	switch models.PlanTier(strings.ToLower(strings.TrimSpace(raw))) {
	case models.PlanAgency:
		return models.PlanAgency
	case models.PlanPro:
		return models.PlanPro
	case models.PlanFree:
		return models.PlanFree
	default:
		return models.PlanFree
	}
}

func (h *Handler) RazorpayWebhook(c *fiber.Ctx) error {
	body := c.Body()
	sig := c.Get("X-Razorpay-Signature")
	if !services.VerifyHMACSHA256(body, sig, h.cfg.RazorpayWebhookSecret) {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"error": "invalid razorpay webhook signature"})
	}

	var evt struct {
		Event   string `json:"event"`
		Payload struct {
			Subscription struct {
				Entity struct {
					ID     string            `json:"id"`
					Status string            `json:"status"`
					Notes  map[string]string `json:"notes"`
				} `json:"entity"`
			} `json:"subscription"`
		} `json:"payload"`
	}
	if err := json.Unmarshal(body, &evt); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid webhook json"})
	}

	entity := evt.Payload.Subscription.Entity
	wsID := entity.Notes["workspace_id"]
	plan := normalizeWebhookPlan(entity.Notes["plan_tier"])
	status := strings.ToLower(strings.TrimSpace(entity.Status))
	switch status {
	case "", "authenticated", "active", "activated":
		status = "active"
	case "cancelled", "canceled", "halted", "completed", "expired":
		status = "canceled"
	}
	if evt.Event == "subscription.cancelled" || evt.Event == "subscription.halted" || evt.Event == "subscription.completed" {
		status = "canceled"
	}

	if wsID != "" {
		if _, err := h.store.UpsertSubscriptionAndPlan(
			c.Context(),
			wsID,
			"razorpay",
			entity.ID,
			plan,
			status,
			time.Now().UTC().Add(30*24*time.Hour),
		); err != nil && !errors.Is(err, store.ErrNotFound) {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
		}
		if h.limiter != nil {
			h.limiter.InvalidatePlanCache(c.Context(), wsID)
		}
	}

	_ = h.store.RecordWebhookEvent(c.Context(), "razorpay", evt.Event, body)
	return c.JSON(fiber.Map{"received": true, "provider": "razorpay"})
}

func (h *Handler) PresignUpload(c *fiber.Ctx) error {
	var req models.PresignRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	if strings.TrimSpace(req.FileName) == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "fileName is required"})
	}
	res, err := h.r2.CreatePresignedUpload(c.Context(), req)
	if errors.Is(err, services.ErrUnsupportedMedia) {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(res)
}

func (h *Handler) PublicPresignTestimonialMedia(c *fiber.Ctx) error {
	ws, err := h.store.GetWorkspaceBySlug(c.Context(), c.Params("workspaceSlug"))
	if errors.Is(err, store.ErrNotFound) {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "workspace not found"})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	var req models.PresignRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	if strings.TrimSpace(req.FileName) == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "fileName is required"})
	}
	req.StudioType = "testimonial"
	res, err := h.r2.CreatePresignedUpload(c.Context(), req)
	if errors.Is(err, services.ErrUnsupportedMedia) {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	if res.Mode == "local" {
		res.UploadURL = "/api/v1/public/storage/local/" + url.PathEscape(ws.Slug) + "?key=" + url.QueryEscape(res.ObjectKey)
	}
	return c.JSON(res)
}

func (h *Handler) UploadLocalMedia(c *fiber.Ctx) error {
	if slug := strings.TrimSpace(c.Params("workspaceSlug")); slug != "" {
		if _, err := h.store.GetWorkspaceBySlug(c.Context(), slug); err != nil {
			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "workspace not found"})
		}
	}
	key := strings.TrimSpace(c.Query("key"))
	if key == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "key query parameter is required"})
	}
	if len(c.Body()) == 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "empty upload body"})
	}
	publicURL, err := h.r2.SaveLocalObject(key, c.Body())
	if errors.Is(err, services.ErrUnsupportedMedia) {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"objectKey": key, "publicUrl": publicURL})
}

func (h *Handler) ServeLocalMedia(c *fiber.Ctx) error {
	key, err := url.PathUnescape(c.Params("*"))
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid media path"})
	}
	target, err := h.r2.ResolveLocalPath(key)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
	if _, err := os.Stat(target); errors.Is(err, os.ErrNotExist) {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "media file not found"})
	}
	if ctype := mime.TypeByExtension(strings.ToLower(filepath.Ext(target))); ctype != "" {
		c.Set("Content-Type", ctype)
	}
	c.Set("Cross-Origin-Resource-Policy", "cross-origin")
	c.Set("Cache-Control", "public, max-age=31536000, immutable")
	return c.SendFile(target, false)
}

func (h *Handler) PublicEmbed(c *fiber.Ctx) error {
	slug := c.Params("slug")

	if ws, err := h.store.GetWorkspaceBySlug(c.Context(), slug); err == nil {
		kit, err := h.store.GetBrandKit(c.Context(), ws.ID)
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
		}
		items, err := h.store.ListTestimonials(c.Context(), ws.ID, string(models.TestimonialApproved))
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
		}
		for i := range items {
			items[i] = h.hydrateTestimonialMedia(items[i])
		}
		plan := h.resolveWorkspacePlan(c.Context(), ws.ID)
		return c.JSON(models.EmbedPayload{
			Workspace:     &ws,
			BrandKit:      kit,
			Testimonials:  items,
			PlanTier:      plan,
			ShowPoweredBy: !models.LimitsForPlan(plan).CanRemoveBadge,
		})
	}

	if tour, err := h.store.GetTourByIDOrSlug(c.Context(), slug); err == nil {
		kit, _ := h.store.GetBrandKit(c.Context(), tour.WorkspaceID)
		plan := h.resolveWorkspacePlan(c.Context(), tour.WorkspaceID)
		hydrated := h.hydrateTourMedia(tour)
		return c.JSON(models.EmbedPayload{
			Tour:          &hydrated,
			BrandKit:      kit,
			PlanTier:      plan,
			ShowPoweredBy: !models.LimitsForPlan(plan).CanRemoveBadge,
		})
	}

	if sc, err := h.store.GetShowcase3DByIDOrSlug(c.Context(), slug); err == nil {
		kit, _ := h.store.GetBrandKit(c.Context(), sc.WorkspaceID)
		plan := h.resolveWorkspacePlan(c.Context(), sc.WorkspaceID)
		hydrated := h.hydrate3DMedia(sc)
		return c.JSON(models.EmbedPayload{
			Showcase3D:    &hydrated,
			BrandKit:      kit,
			PlanTier:      plan,
			ShowPoweredBy: !models.LimitsForPlan(plan).CanRemoveBadge,
		})
	}

	if deck, err := h.store.GetSocialDeckByID(c.Context(), slug); err == nil {
		kit, _ := h.store.GetBrandKit(c.Context(), deck.WorkspaceID)
		plan := h.resolveWorkspacePlan(c.Context(), deck.WorkspaceID)
		return c.JSON(models.EmbedPayload{
			SocialDeck:    &deck,
			BrandKit:      kit,
			PlanTier:      plan,
			ShowPoweredBy: !models.LimitsForPlan(plan).CanRemoveBadge,
		})
	}

	if vp, err := h.store.GetVideoProjectByID(c.Context(), slug); err == nil {
		kit, _ := h.store.GetBrandKit(c.Context(), vp.WorkspaceID)
		plan := h.resolveWorkspacePlan(c.Context(), vp.WorkspaceID)
		hydrated := h.hydrateVideoMedia(vp)
		return c.JSON(models.EmbedPayload{
			Video:         &hydrated,
			BrandKit:      kit,
			PlanTier:      plan,
			ShowPoweredBy: !models.LimitsForPlan(plan).CanRemoveBadge,
		})
	}

	return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "embed target not found"})
}

func (h *Handler) PublicSocialDeck(c *fiber.Ctx) error {
	deck, err := h.store.GetSocialDeckByID(c.Context(), c.Params("id"))
	if errors.Is(err, store.ErrNotFound) {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "social deck not found"})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	kit, _ := h.store.GetBrandKit(c.Context(), deck.WorkspaceID)
	plan := h.resolveWorkspacePlan(c.Context(), deck.WorkspaceID)
	return c.JSON(models.EmbedPayload{
		SocialDeck:    &deck,
		BrandKit:      kit,
		PlanTier:      plan,
		ShowPoweredBy: !models.LimitsForPlan(plan).CanRemoveBadge,
	})
}

func (h *Handler) PublicVideoProject(c *fiber.Ctx) error {
	vp, err := h.store.GetVideoProjectByID(c.Context(), c.Params("id"))
	if errors.Is(err, store.ErrNotFound) {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "video project not found"})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	kit, _ := h.store.GetBrandKit(c.Context(), vp.WorkspaceID)
	plan := h.resolveWorkspacePlan(c.Context(), vp.WorkspaceID)
	hydrated := h.hydrateVideoMedia(vp)
	return c.JSON(models.EmbedPayload{
		Video:         &hydrated,
		BrandKit:      kit,
		PlanTier:      plan,
		ShowPoweredBy: !models.LimitsForPlan(plan).CanRemoveBadge,
	})
}

func (h *Handler) PublicRecordAnalyticsEvent(c *fiber.Ctx) error {
	var req models.AnalyticsEventRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	evName := strings.ToLower(strings.TrimSpace(req.EventName))
	switch evName {
	case "view", "play", "step_complete", "ar_open", "cta_click":
	default:
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid analytics eventName"})
	}
	wsID := ""
	if strings.TrimSpace(req.WorkspaceSlug) != "" {
		if ws, err := h.store.GetWorkspaceBySlug(c.Context(), req.WorkspaceSlug); err == nil {
			wsID = ws.ID
		}
	}
	target := strings.TrimSpace(req.TargetSlug)
	if wsID == "" && target != "" {
		if ws, err := h.store.GetWorkspaceBySlug(c.Context(), target); err == nil {
			wsID = ws.ID
		} else if tour, err := h.store.GetTourByIDOrSlug(c.Context(), target); err == nil {
			wsID = tour.WorkspaceID
		} else if sc, err := h.store.GetShowcase3DByIDOrSlug(c.Context(), target); err == nil {
			wsID = sc.WorkspaceID
		} else if deck, err := h.store.GetSocialDeckByID(c.Context(), target); err == nil {
			wsID = deck.WorkspaceID
		} else if vp, err := h.store.GetVideoProjectByID(c.Context(), target); err == nil {
			wsID = vp.WorkspaceID
		}
	}
	if wsID == "" {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "target workspace not found"})
	}
	_ = h.store.RecordAnalyticsEvent(c.Context(), wsID, strings.TrimSpace(req.WidgetType), target, evName)
	return c.Status(fiber.StatusAccepted).JSON(fiber.Map{"recorded": true})
}

func (h *Handler) GetAnalyticsSummary(c *fiber.Ctx) error {
	summary, err := h.store.GetAnalyticsSummary(c.Context(), h.activeWorkspaceID(c))
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(summary)
}

func (h *Handler) GetWorkspaceOverview(c *fiber.Ctx) error {
	wsID := h.activeWorkspaceID(c)
	plan := h.resolveWorkspacePlan(c.Context(), wsID)
	limits := models.LimitsForPlan(plan)
	trialActive, trialExpired, trialDays, trialEnds := h.trialStatus(c.Context(), wsID)
	analytics, _ := h.store.GetAnalyticsSummary(c.Context(), wsID)
	testimonials, _ := h.store.ListTestimonials(c.Context(), wsID, "")
	tours, _ := h.store.ListTours(c.Context(), wsID)
	showcases3d, _ := h.store.ListShowcases3D(c.Context(), wsID)
	decks, _ := h.store.ListSocialDecks(c.Context(), wsID)
	videos, _ := h.store.ListVideoProjects(c.Context(), wsID)
	members, _ := h.store.ListWorkspaceMembers(c.Context(), wsID)

	approvedCount := 0
	for _, t := range testimonials {
		if t.Status == models.TestimonialApproved {
			approvedCount++
		}
	}

	sliceTestimonials := testimonials
	if len(sliceTestimonials) > 4 {
		sliceTestimonials = sliceTestimonials[:4]
	}
	sliceTours := tours
	if len(sliceTours) > 3 {
		sliceTours = sliceTours[:3]
	}
	slice3d := showcases3d
	if len(slice3d) > 3 {
		slice3d = slice3d[:3]
	}
	sliceDecks := decks
	if len(sliceDecks) > 3 {
		sliceDecks = sliceDecks[:3]
	}
	sliceVideos := videos
	if len(sliceVideos) > 3 {
		sliceVideos = sliceVideos[:3]
	}

	return c.JSON(fiber.Map{
		"planTier":           plan,
		"limits":             limits,
		"trialActive":        trialActive,
		"trialExpired":       trialExpired,
		"trialDaysRemaining": trialDays,
		"trialEndsAt":        trialEnds,
		"analytics":          analytics,
		"counts": fiber.Map{
			"testimonials":         len(testimonials),
			"approvedTestimonials": approvedCount,
			"tours":                len(tours),
			"showcases3d":          len(showcases3d),
			"decks":                len(decks),
			"videos":               len(videos),
			"members":              len(members),
		},
		"recent": fiber.Map{
			"testimonials": sliceTestimonials,
			"tours":        sliceTours,
			"showcases3d":  slice3d,
			"decks":        sliceDecks,
			"videos":       sliceVideos,
		},
	})
}

// --- Studio 5: Short-Form Video Studio ---

func (h *Handler) hydrateVideoMedia(v models.VideoProject) models.VideoProject {
	if v.BgMediaR2Key != "" {
		v.BgMediaURL = h.mediaURLForKey(v.BgMediaR2Key)
	}
	if v.AudioR2Key != "" {
		v.AudioURL = h.mediaURLForKey(v.AudioR2Key)
	}
	if v.ExportedR2Key != "" {
		v.ExportedURL = h.mediaURLForKey(v.ExportedR2Key)
	}
	return v
}

func (h *Handler) ListVideoProjects(c *fiber.Ctx) error {
	items, err := h.store.ListVideoProjects(c.Context(), h.activeWorkspaceID(c))
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	for i := range items {
		items[i] = h.hydrateVideoMedia(items[i])
	}
	return c.JSON(fiber.Map{"items": items})
}

func (h *Handler) CreateVideoProject(c *fiber.Ctx) error {
	var req models.VideoProject
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	if strings.TrimSpace(req.Title) == "" {
		req.Title = "Untitled Video"
	}
	if req.CaptionStyle != "" && !models.ValidCaptionStyle(req.CaptionStyle) {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid caption_style"})
	}
	if req.AspectRatio != "" && !models.ValidVideoAspectRatio(req.AspectRatio) {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid aspect_ratio"})
	}
	req.WorkspaceID = h.activeWorkspaceID(c)
	created, err := h.store.CreateVideoProject(c.Context(), req)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.Status(fiber.StatusCreated).JSON(h.hydrateVideoMedia(created))
}

func (h *Handler) UpdateVideoProject(c *fiber.Ctx) error {
	var req models.VideoProject
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	if req.CaptionStyle != "" && !models.ValidCaptionStyle(req.CaptionStyle) {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid caption_style"})
	}
	if req.AspectRatio != "" && !models.ValidVideoAspectRatio(req.AspectRatio) {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid aspect_ratio"})
	}
	updated, err := h.store.UpdateVideoProject(c.Context(), h.activeWorkspaceID(c), c.Params("id"), req)
	if errors.Is(err, store.ErrNotFound) {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "video project not found"})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(h.hydrateVideoMedia(updated))
}

func (h *Handler) DeleteVideoProject(c *fiber.Ctx) error {
	err := h.store.DeleteVideoProject(c.Context(), h.activeWorkspaceID(c), c.Params("id"))
	if errors.Is(err, store.ErrNotFound) {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "video project not found"})
	}
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.SendStatus(fiber.StatusNoContent)
}

func (h *Handler) GenerateVideoScript(c *fiber.Ctx) error {
	var req models.GenerateScriptRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	if strings.TrimSpace(req.Topic) == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "topic is required"})
	}
	resp, err := h.scripts.GenerateShortFormScript(c.Context(), req.Topic)
	if err != nil {
		return c.Status(fiber.StatusBadGateway).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(resp)
}
