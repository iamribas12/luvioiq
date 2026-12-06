package store

import (
	"context"
	"encoding/json"
	"errors"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/google/uuid"
	"github.com/showcraft/api/internal/models"
	"github.com/showcraft/api/internal/services"
)

var (
	ErrNotFound      = errors.New("not found")
	ErrAlreadyExists = errors.New("already exists")
)

const (
	DemoUserID      = "00000000-0000-0000-0000-000000000001"
	DemoWorkspaceID = "00000000-0000-0000-0000-000000000010"
)

type Store interface {
	CreateUserWithWorkspace(ctx context.Context, email, passwordHash, fullName, workspaceName string) (models.User, models.Workspace, error)
	GetUserByEmail(ctx context.Context, email string) (models.User, error)
	GetUserByID(ctx context.Context, id string) (models.User, error)
	ListWorkspacesByOwner(ctx context.Context, ownerID string) ([]models.Workspace, error)
	CanAccessWorkspace(ctx context.Context, userID, workspaceID string) bool
	CreateWorkspace(ctx context.Context, ownerID, name string) (models.Workspace, error)
	UpdateWorkspace(ctx context.Context, workspaceID string, req models.UpdateWorkspaceRequest) (models.Workspace, error)
	GetWorkspaceByID(ctx context.Context, workspaceID string) (models.Workspace, error)
	GetWorkspaceBySlug(ctx context.Context, slug string) (models.Workspace, error)

	ListWorkspaceMembers(ctx context.Context, workspaceID string) ([]models.WorkspaceMember, error)
	AddWorkspaceMember(ctx context.Context, workspaceID, email, role string) (models.WorkspaceMember, error)
	AcceptWorkspaceInvite(ctx context.Context, userID, userEmail, token string) (models.Workspace, error)
	DeleteWorkspaceMember(ctx context.Context, workspaceID, memberID string) error
	SetWorkspaceTrialEnd(ctx context.Context, workspaceID string, trialEndsAt *time.Time) error

	CreatePasswordResetToken(ctx context.Context, email, tokenHash string, expiresAt time.Time) (models.User, error)
	ConsumePasswordResetToken(ctx context.Context, tokenHash, newPasswordHash string) error

	GetBrandKit(ctx context.Context, workspaceID string) (models.BrandKit, error)
	SaveBrandKit(ctx context.Context, workspaceID string, kit models.BrandKit) (models.BrandKit, error)

	ListTestimonials(ctx context.Context, workspaceID, status string) ([]models.Testimonial, error)
	CreateTestimonial(ctx context.Context, t models.Testimonial) (models.Testimonial, error)
	UpdateTestimonial(ctx context.Context, workspaceID, id string, patch models.Testimonial) (models.Testimonial, error)
	UpdateTestimonialStatus(ctx context.Context, workspaceID, id string, status models.TestimonialStatus) (models.Testimonial, error)
	DeleteTestimonial(ctx context.Context, workspaceID, id string) error

	ListTours(ctx context.Context, workspaceID string) ([]models.ProductTour, error)
	GetTourByIDOrSlug(ctx context.Context, idOrSlug string) (models.ProductTour, error)
	CreateTour(ctx context.Context, tour models.ProductTour) (models.ProductTour, error)
	UpdateTour(ctx context.Context, workspaceID, id string, tour models.ProductTour) (models.ProductTour, error)
	DeleteTour(ctx context.Context, workspaceID, id string) error

	ListShowcases3D(ctx context.Context, workspaceID string) ([]models.Showcase3D, error)
	GetShowcase3DByIDOrSlug(ctx context.Context, idOrSlug string) (models.Showcase3D, error)
	CreateShowcase3D(ctx context.Context, s models.Showcase3D) (models.Showcase3D, error)
	UpdateShowcase3D(ctx context.Context, workspaceID, id string, s models.Showcase3D) (models.Showcase3D, error)
	DeleteShowcase3D(ctx context.Context, workspaceID, id string) error

	GetSubscription(ctx context.Context, workspaceID string) (models.Subscription, error)
	UpsertSubscriptionAndPlan(ctx context.Context, workspaceID, provider, providerSubID string, plan models.PlanTier, status string, periodEnd time.Time) (models.Subscription, error)

	ListVideoProjects(ctx context.Context, workspaceID string) ([]models.VideoProject, error)
	GetVideoProjectByID(ctx context.Context, id string) (models.VideoProject, error)
	CreateVideoProject(ctx context.Context, v models.VideoProject) (models.VideoProject, error)
	UpdateVideoProject(ctx context.Context, workspaceID, id string, patch models.VideoProject) (models.VideoProject, error)
	DeleteVideoProject(ctx context.Context, workspaceID, id string) error

	ListSocialDecks(ctx context.Context, workspaceID string) ([]models.SocialDeck, error)
	GetSocialDeckByID(ctx context.Context, id string) (models.SocialDeck, error)
	SaveSocialDeck(ctx context.Context, deck models.SocialDeck) (models.SocialDeck, error)
	DeleteSocialDeck(ctx context.Context, workspaceID, id string) error

	GetMonthlyUsage(ctx context.Context, workspaceID, eventType, periodYM string) (int, error)
	IncrementMonthlyUsage(ctx context.Context, workspaceID, eventType, periodYM string) (int, error)

	RecordAnalyticsEvent(ctx context.Context, workspaceID, widgetType, targetSlug, eventName string) error
	GetAnalyticsSummary(ctx context.Context, workspaceID string) (models.AnalyticsSummary, error)

	RecordWebhookEvent(ctx context.Context, provider, eventType string, payload json.RawMessage) error
	BackendName() string
}

type resetTokenRecord struct {
	UserID    string
	ExpiresAt time.Time
	Used      bool
}

type analyticsRecord struct {
	WorkspaceID string
	WidgetType  string
	TargetSlug  string
	EventName   string
	CreatedAt   time.Time
}

type MemoryStore struct {
	mu            sync.RWMutex
	users         map[string]models.User
	usersByEmail  map[string]string
	workspaces    map[string]models.Workspace
	members       map[string][]models.WorkspaceMember
	resetTokens   map[string]resetTokenRecord
	usageEvents   map[string]int
	brandKits     map[string]models.BrandKit
	testimonials  map[string]models.Testimonial
	tours         map[string]models.ProductTour
	showcases3D   map[string]models.Showcase3D
	videoProjects map[string]models.VideoProject
	socialDecks   map[string]models.SocialDeck
	subscriptions map[string]models.Subscription
	analytics     []analyticsRecord
	webhooks      []string
}

func NewMemoryStore() *MemoryStore {
	now := time.Now().UTC()
	demoHash, _ := services.HashPassword("luvioiq-demo")

	s := &MemoryStore{
		users:         make(map[string]models.User),
		usersByEmail:  make(map[string]string),
		workspaces:    make(map[string]models.Workspace),
		members:       make(map[string][]models.WorkspaceMember),
		resetTokens:   make(map[string]resetTokenRecord),
		usageEvents:   make(map[string]int),
		brandKits:     make(map[string]models.BrandKit),
		testimonials:  make(map[string]models.Testimonial),
		tours:         make(map[string]models.ProductTour),
		showcases3D:   make(map[string]models.Showcase3D),
		videoProjects: make(map[string]models.VideoProject),
		socialDecks:   make(map[string]models.SocialDeck),
		subscriptions: make(map[string]models.Subscription),
	}

	demoUser := models.User{
		ID:           DemoUserID,
		Email:        "demo@luvioiq.com",
		PasswordHash: demoHash,
		FullName:     "Alex Rivera",
		CreatedAt:    now,
	}
	s.users[demoUser.ID] = demoUser
	s.usersByEmail[demoUser.Email] = demoUser.ID

	ws1 := models.Workspace{
		ID:        DemoWorkspaceID,
		OwnerID:   DemoUserID,
		Name:      "LuvioIQ HQ",
		Slug:      "luvioiq-hq",
		PlanTier:  models.PlanPro,
		CreatedAt: now,
	}
	trialEnd := now.Add(72 * time.Hour)
	ws2 := models.Workspace{
		ID:          "00000000-0000-0000-0000-000000000011",
		OwnerID:     DemoUserID,
		Name:        "Acme Robotics",
		Slug:        "acme-robotics",
		PlanTier:    models.PlanFree,
		TrialEndsAt: &trialEnd,
		CreatedAt:   now.Add(time.Second),
	}
	s.workspaces[ws1.ID] = ws1
	s.workspaces[ws2.ID] = ws2
	s.members[ws1.ID] = []models.WorkspaceMember{
		{
			ID:          "60000000-0000-0000-0000-000000000001",
			WorkspaceID: ws1.ID,
			UserID:      demoUser.ID,
			Email:       demoUser.Email,
			Role:        "owner",
			Status:      "active",
			InvitedAt:   now,
		},
	}
	s.members[ws2.ID] = []models.WorkspaceMember{
		{
			ID:          "60000000-0000-0000-0000-000000000002",
			WorkspaceID: ws2.ID,
			UserID:      demoUser.ID,
			Email:       demoUser.Email,
			Role:        "owner",
			Status:      "active",
			InvitedAt:   now,
		},
	}

	s.subscriptions[ws1.ID] = models.Subscription{
		ID:               "30000000-0000-0000-0000-000000000001",
		WorkspaceID:      ws1.ID,
		Provider:         "razorpay",
		ProviderSubID:    "sub_rzp_demo_pro",
		PlanTier:         models.PlanPro,
		Status:           "active",
		CurrentPeriodEnd: now.Add(30 * 24 * time.Hour),
	}

	s.brandKits[ws1.ID] = models.BrandKit{
		ID:             "00000000-0000-0000-0000-000000000100",
		WorkspaceID:    ws1.ID,
		WebsiteURL:     "https://luvioiq.com",
		PrimaryColor:   "#2563EB",
		SecondaryColor: "#10B981",
		BgColor:        "#0A0A0B",
		TextColor:      "#FAFAFA",
		HeadingFont:              "Plus Jakarta Sans",
		BodyFont:                 "Inter",
		LogoURL:                  "",
		DefaultTestimonialLayout: "bento",
		UpdatedAt:                now,
	}
	s.brandKits[ws2.ID] = models.BrandKit{
		ID:                       "00000000-0000-0000-0000-000000000101",
		WorkspaceID:              ws2.ID,
		WebsiteURL:               "https://acme.example",
		PrimaryColor:             "#F97316",
		SecondaryColor:           "#38BDF8",
		BgColor:                  "#0A0A0B",
		TextColor:                "#FAFAFA",
		HeadingFont:              "Space Grotesk",
		BodyFont:                 "Inter",
		LogoURL:                  "",
		DefaultTestimonialLayout: "bento",
		UpdatedAt:                now,
	}

	seedTestimonials := []models.Testimonial{
		{
			ID:            "10000000-0000-0000-0000-000000000001",
			WorkspaceID:   ws1.ID,
			AuthorName:    "Elena Vance",
			AuthorRole:    "VP of Growth",
			AuthorCompany: "Northstar Cloud",
			Rating:        5,
			Content:       "Replacing static screenshots with interactive product tours and verified customer walls lifted our enterprise demo conversion rate by 38% in three weeks.",
			Status:        models.TestimonialApproved,
			CreatedAt:     now.Add(-24 * time.Hour),
		},
		{
			ID:            "10000000-0000-0000-0000-000000000002",
			WorkspaceID:   ws1.ID,
			AuthorName:    "Rohan Mehta",
			AuthorRole:    "Founder",
			AuthorCompany: "Kinetix Hardware",
			Rating:        5,
			Content:       "Third-party widgets always clashed with our storefront theme. LuvioIQ embeds dropped right in with crisp typography and zero layout drift.",
			Status:        models.TestimonialApproved,
			CreatedAt:     now.Add(-18 * time.Hour),
		},
		{
			ID:            "10000000-0000-0000-0000-000000000003",
			WorkspaceID:   ws1.ID,
			AuthorName:    "Clara Lindqvist",
			AuthorRole:    "Head of Content",
			AuthorCompany: "NordicPay",
			Rating:        5,
			Content:       "Social Studio cut our weekly LinkedIn creative turnaround from eight hours to twenty minutes while keeping every deck strictly on-brand.",
			Status:        models.TestimonialApproved,
			CreatedAt:     now.Add(-12 * time.Hour),
		},
		{
			ID:            "10000000-0000-0000-0000-000000000004",
			WorkspaceID:   ws1.ID,
			AuthorName:    "Marcus Chen",
			AuthorRole:    "Product Marketing Lead",
			AuthorCompany: "Vektor Labs",
			Rating:        5,
			Content:       "Our buyers inspect every hardware SKU in 3D before booking a call. Sales cycles shortened by nearly two weeks.",
			Status:        models.TestimonialApproved,
			CreatedAt:     now.Add(-6 * time.Hour),
		},
		{
			ID:            "10000000-0000-0000-0000-000000000005",
			WorkspaceID:   ws1.ID,
			AuthorName:    "Hannah O'Connor",
			AuthorRole:    "Demand Gen Director",
			AuthorCompany: "ScaleGrid",
			Rating:        4,
			Content:       "Collecting 30-second customer clips through a single branded link doubled our monthly testimonial volume.",
			Status:        models.TestimonialPending,
			CreatedAt:     now.Add(-2 * time.Hour),
		},
	}
	for _, t := range seedTestimonials {
		s.testimonials[t.ID] = t
	}

	tour := models.ProductTour{
		ID:          "20000000-0000-0000-0000-000000000001",
		WorkspaceID: ws1.ID,
		Title:       "Revenue Analytics Walkthrough",
		Slug:        "analytics-product-tour",
		FrameStyle:  models.FrameBrowser,
		Steps: []models.TourStep{
			{
				ID:          "step-1",
				XPercent:    26,
				YPercent:    34,
				ZoomScale:   1.35,
				Title:       "Net Revenue Pulse",
				Description: "Track net dollar retention, expansion MRR, and cohort health from one unified view.",
				CTAText:     "Inspect filters",
				CTAURL:      "#",
			},
			{
				ID:          "step-2",
				XPercent:    72,
				YPercent:    46,
				ZoomScale:   1.45,
				Title:       "Cohort Segmentation",
				Description: "Compare enterprise and self-serve retention curves side by side with zero manual exports.",
				CTAText:     "View reporting",
				CTAURL:      "#",
			},
			{
				ID:          "step-3",
				XPercent:    52,
				YPercent:    76,
				ZoomScale:   1.25,
				Title:       "Shareable Executive Briefs",
				Description: "Publish live branded walkthroughs directly into onboarding portals and sales decks.",
				CTAText:     "Book a demo",
				CTAURL:      "https://luvioiq.com",
			},
		},
		CreatedAt: now.Add(-10 * time.Hour),
	}
	s.tours[tour.ID] = tour

	showcase := models.Showcase3D{
		ID:          "40000000-0000-0000-0000-000000000001",
		WorkspaceID: ws1.ID,
		Title:       "Studio Reference Headphones",
		Slug:        "studio-headphones",
		ModelURL:    "/models/studio-headphones.glb",
		Variant:     models.VariantSplitEcommerce,
		PriceLabel:  "$349",
		BuyNowURL:   "https://luvioiq.com/pricing",
		ColorSwatches: []models.ColorSwatch3D{
			{Name: "Titanium", Hex: "#94A3B8"},
			{Name: "Cobalt", Hex: "#2563EB"},
			{Name: "Obsidian", Hex: "#18181B"},
		},
		Hotspots: []models.Hotspot3D{
			{
				Position: "0.02m 0.18m 0.08m",
				Normal:   "0m 1m 0m",
				Label:    "Acoustic Drivers",
				Detail:   "45mm planar magnetic transducers for zero-distortion mixing",
			},
			{
				Position: "-0.10m 0.04m 0.02m",
				Normal:   "-1m 0m 0m",
				Label:    "Anodized Hinge",
				Detail:   "CNC-machined aerospace aluminum frame (265 g)",
			},
		},
		CreatedAt: now.Add(-12 * time.Hour),
	}
	s.showcases3D[showcase.ID] = showcase

	vp := models.VideoProject{
		ID:           "50000000-0000-0000-0000-000000000001",
		WorkspaceID:  ws1.ID,
		Title:        "Q4 Launch Brief",
		TopicOrURL:   "Interactive product proof for B2B SaaS",
		CaptionStyle: models.CaptionBoldCenter,
		AspectRatio:  models.Aspect9x16,
		ScriptSegments: []models.ScriptSegment{
			{Text: "Most B2B teams lose buyers on static landing pages.", StartSec: 0, EndSec: 5, HighlightWord: "lose"},
			{Text: "Show verified customer walls and interactive walkthroughs.", StartSec: 5, EndSec: 10, HighlightWord: "walkthroughs"},
			{Text: "Sync one Brand Kit across every launch channel.", StartSec: 10, EndSec: 15, HighlightWord: "Brand"},
		},
		CreatedAt: now.Add(-4 * time.Hour),
	}
	s.videoProjects[vp.ID] = vp

	return s
}

func (s *MemoryStore) BackendName() string { return "memory" }

func (s *MemoryStore) CreateUserWithWorkspace(_ context.Context, email, passwordHash, fullName, workspaceName string) (models.User, models.Workspace, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	email = strings.ToLower(strings.TrimSpace(email))
	if _, exists := s.usersByEmail[email]; exists {
		return models.User{}, models.Workspace{}, ErrAlreadyExists
	}
	now := time.Now().UTC()
	user := models.User{
		ID:           uuid.NewString(),
		Email:        email,
		PasswordHash: passwordHash,
		FullName:     fullName,
		CreatedAt:    now,
	}
	if strings.TrimSpace(workspaceName) == "" {
		workspaceName = fullName + "'s Workspace"
	}
	trialEnds := now.Add(72 * time.Hour)
	ws := models.Workspace{
		ID:          uuid.NewString(),
		OwnerID:     user.ID,
		Name:        workspaceName,
		Slug:        slugify(workspaceName) + "-" + uuid.NewString()[:4],
		PlanTier:    models.PlanFree,
		TrialEndsAt: &trialEnds,
		CreatedAt:   now,
	}
	s.users[user.ID] = user
	s.usersByEmail[email] = user.ID
	s.workspaces[ws.ID] = ws
	s.brandKits[ws.ID] = models.BrandKit{
		ID:                       uuid.NewString(),
		WorkspaceID:              ws.ID,
		PrimaryColor:             "#2563EB",
		SecondaryColor:           "#10B981",
		BgColor:                  "#0A0A0B",
		TextColor:                "#FAFAFA",
		HeadingFont:              "Plus Jakarta Sans",
		BodyFont:                 "Inter",
		DefaultTestimonialLayout: "bento",
		UpdatedAt:                now,
	}
	s.members[ws.ID] = []models.WorkspaceMember{
		{
			ID:          uuid.NewString(),
			WorkspaceID: ws.ID,
			UserID:      user.ID,
			Email:       user.Email,
			Role:        "owner",
			Status:      "active",
			InvitedAt:   now,
		},
	}
	// Link any pre-existing workspace invitations for this email
	for wsID, list := range s.members {
		for idx := range list {
			if strings.EqualFold(list[idx].Email, email) && list[idx].Status == "invited" {
				list[idx].UserID = user.ID
				list[idx].Status = "active"
			}
		}
		s.members[wsID] = list
	}
	return user, ws, nil
}

func (s *MemoryStore) GetUserByEmail(_ context.Context, email string) (models.User, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	id, ok := s.usersByEmail[strings.ToLower(strings.TrimSpace(email))]
	if !ok {
		return models.User{}, ErrNotFound
	}
	return s.users[id], nil
}

func (s *MemoryStore) GetUserByID(_ context.Context, id string) (models.User, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	u, ok := s.users[id]
	if !ok {
		return models.User{}, ErrNotFound
	}
	return u, nil
}

func (s *MemoryStore) ListWorkspacesByOwner(_ context.Context, ownerID string) ([]models.Workspace, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	userEmail := ""
	if u, ok := s.users[ownerID]; ok {
		userEmail = u.Email
	}
	seen := make(map[string]bool)
	var out []models.Workspace
	for _, ws := range s.workspaces {
		if ws.OwnerID == ownerID {
			seen[ws.ID] = true
			out = append(out, ws)
			continue
		}
		for _, m := range s.members[ws.ID] {
			if m.UserID == ownerID || (userEmail != "" && strings.EqualFold(m.Email, userEmail)) {
				if !seen[ws.ID] {
					seen[ws.ID] = true
					out = append(out, ws)
				}
				break
			}
		}
	}
	sort.Slice(out, func(i, j int) bool {
		return out[i].CreatedAt.Before(out[j].CreatedAt)
	})
	return out, nil
}

func (s *MemoryStore) CanAccessWorkspace(_ context.Context, userID, workspaceID string) bool {
	s.mu.RLock()
	defer s.mu.RUnlock()
	ws, ok := s.workspaces[workspaceID]
	if !ok {
		return false
	}
	if ws.OwnerID == userID {
		return true
	}
	userEmail := ""
	if u, ok := s.users[userID]; ok {
		userEmail = u.Email
	}
	for _, m := range s.members[workspaceID] {
		if m.UserID == userID || (userEmail != "" && strings.EqualFold(m.Email, userEmail)) {
			return true
		}
	}
	return false
}

func (s *MemoryStore) CreateWorkspace(_ context.Context, ownerID, name string) (models.Workspace, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	now := time.Now().UTC()
	name = strings.TrimSpace(name)
	if name == "" {
		name = "New Workspace"
	}
	planTier := models.PlanFree
	for _, existing := range s.workspaces {
		if existing.OwnerID == ownerID && models.PlanRank(existing.PlanTier) > models.PlanRank(planTier) {
			planTier = existing.PlanTier
		}
	}
	ws := models.Workspace{
		ID:        uuid.NewString(),
		OwnerID:   ownerID,
		Name:      name,
		Slug:      slugify(name) + "-" + uuid.NewString()[:4],
		PlanTier:  planTier,
		CreatedAt: now,
	}
	s.workspaces[ws.ID] = ws
	s.brandKits[ws.ID] = models.BrandKit{
		ID:                       uuid.NewString(),
		WorkspaceID:              ws.ID,
		PrimaryColor:             "#2563EB",
		SecondaryColor:           "#10B981",
		BgColor:                  "#0A0A0B",
		TextColor:                "#FAFAFA",
		HeadingFont:              "Plus Jakarta Sans",
		BodyFont:                 "Inter",
		DefaultTestimonialLayout: "bento",
		UpdatedAt:                now,
	}
	if owner, ok := s.users[ownerID]; ok {
		s.members[ws.ID] = []models.WorkspaceMember{
			{
				ID:          uuid.NewString(),
				WorkspaceID: ws.ID,
				UserID:      ownerID,
				Email:       owner.Email,
				Role:        "owner",
				Status:      "active",
				InvitedAt:   now,
			},
		}
	}
	return ws, nil
}

func (s *MemoryStore) UpdateWorkspace(_ context.Context, workspaceID string, req models.UpdateWorkspaceRequest) (models.Workspace, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	ws, ok := s.workspaces[workspaceID]
	if !ok {
		return models.Workspace{}, ErrNotFound
	}
	if name := strings.TrimSpace(req.Name); name != "" {
		ws.Name = name
	}
	if req.DomainVerified != nil {
		ws.DomainVerified = *req.DomainVerified
	}
	if req.CustomDomain != "" || strings.TrimSpace(req.Name) == "" {
		nextDomain := strings.TrimSpace(strings.ToLower(req.CustomDomain))
		if nextDomain != ws.CustomDomain && req.DomainVerified == nil {
			ws.DomainVerified = false
		}
		ws.CustomDomain = nextDomain
	}
	s.workspaces[workspaceID] = ws
	return ws, nil
}

func (s *MemoryStore) SetWorkspaceTrialEnd(_ context.Context, workspaceID string, trialEndsAt *time.Time) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	ws, ok := s.workspaces[workspaceID]
	if !ok {
		return ErrNotFound
	}
	ws.TrialEndsAt = trialEndsAt
	s.workspaces[workspaceID] = ws
	return nil
}

func (s *MemoryStore) ListWorkspaceMembers(_ context.Context, workspaceID string) ([]models.WorkspaceMember, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	list := s.members[workspaceID]
	out := make([]models.WorkspaceMember, len(list))
	copy(out, list)
	return out, nil
}

func (s *MemoryStore) AddWorkspaceMember(_ context.Context, workspaceID, email, role string) (models.WorkspaceMember, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	email = strings.ToLower(strings.TrimSpace(email))
	if role != "owner" && role != "editor" {
		role = "editor"
	}
	for _, existing := range s.members[workspaceID] {
		if strings.EqualFold(existing.Email, email) {
			return existing, ErrAlreadyExists
		}
	}
	uid := s.usersByEmail[email]
	status := "invited"
	token := uuid.NewString()
	if uid != "" {
		status = "active"
		token = ""
	}
	m := models.WorkspaceMember{
		ID:          uuid.NewString(),
		WorkspaceID: workspaceID,
		UserID:      uid,
		Email:       email,
		Role:        role,
		Status:      status,
		InviteToken: token,
		InvitedAt:   time.Now().UTC(),
	}
	s.members[workspaceID] = append(s.members[workspaceID], m)
	return m, nil
}

func (s *MemoryStore) AcceptWorkspaceInvite(_ context.Context, userID, userEmail, token string) (models.Workspace, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	token = strings.TrimSpace(token)
	if token == "" {
		return models.Workspace{}, ErrNotFound
	}
	for wsID, list := range s.members {
		for idx := range list {
			if list[idx].InviteToken == token && list[idx].InviteToken != "" {
				list[idx].UserID = userID
				list[idx].Status = "active"
				list[idx].InviteToken = ""
				if list[idx].Email == "" && userEmail != "" {
					list[idx].Email = strings.ToLower(strings.TrimSpace(userEmail))
				}
				s.members[wsID] = list
				ws, ok := s.workspaces[wsID]
				if !ok {
					return models.Workspace{}, ErrNotFound
				}
				return ws, nil
			}
		}
	}
	return models.Workspace{}, ErrNotFound
}

func (s *MemoryStore) DeleteWorkspaceMember(_ context.Context, workspaceID, memberID string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	list := s.members[workspaceID]
	for idx, m := range list {
		if m.ID == memberID {
			if m.Role == "owner" {
				return errors.New("cannot remove workspace owner")
			}
			s.members[workspaceID] = append(list[:idx], list[idx+1:]...)
			return nil
		}
	}
	return ErrNotFound
}

func (s *MemoryStore) CreatePasswordResetToken(_ context.Context, email, tokenHash string, expiresAt time.Time) (models.User, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	uid, ok := s.usersByEmail[strings.ToLower(strings.TrimSpace(email))]
	if !ok {
		return models.User{}, ErrNotFound
	}
	s.resetTokens[tokenHash] = resetTokenRecord{
		UserID:    uid,
		ExpiresAt: expiresAt,
	}
	return s.users[uid], nil
}

func (s *MemoryStore) ConsumePasswordResetToken(_ context.Context, tokenHash, newPasswordHash string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	rec, ok := s.resetTokens[tokenHash]
	if !ok || rec.Used || time.Now().UTC().After(rec.ExpiresAt) {
		return ErrNotFound
	}
	u, ok := s.users[rec.UserID]
	if !ok {
		return ErrNotFound
	}
	u.PasswordHash = newPasswordHash
	s.users[u.ID] = u
	rec.Used = true
	s.resetTokens[tokenHash] = rec
	return nil
}

func (s *MemoryStore) GetWorkspaceByID(_ context.Context, workspaceID string) (models.Workspace, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	ws, ok := s.workspaces[workspaceID]
	if !ok {
		return models.Workspace{}, ErrNotFound
	}
	return ws, nil
}

func (s *MemoryStore) GetWorkspaceBySlug(_ context.Context, slug string) (models.Workspace, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	for _, ws := range s.workspaces {
		if ws.Slug == slug || ws.ID == slug {
			return ws, nil
		}
	}
	return models.Workspace{}, ErrNotFound
}

func (s *MemoryStore) GetBrandKit(_ context.Context, workspaceID string) (models.BrandKit, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	if workspaceID == "" {
		workspaceID = DemoWorkspaceID
	}
	kit, ok := s.brandKits[workspaceID]
	if !ok {
		return models.BrandKit{
			ID:             uuid.NewString(),
			WorkspaceID:    workspaceID,
			PrimaryColor:   "#2563EB",
			SecondaryColor: "#10B981",
			BgColor:        "#0A0A0B",
			TextColor:      "#FAFAFA",
			HeadingFont:    "Plus Jakarta Sans",
			BodyFont:       "Inter",
			UpdatedAt:      time.Now().UTC(),
		}, nil
	}
	return kit, nil
}

func (s *MemoryStore) SaveBrandKit(_ context.Context, workspaceID string, kit models.BrandKit) (models.BrandKit, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if workspaceID == "" {
		workspaceID = DemoWorkspaceID
	}
	if kit.ID == "" {
		kit.ID = uuid.NewString()
	}
	if kit.DefaultTestimonialLayout == "" {
		if prev, ok := s.brandKits[workspaceID]; ok && prev.DefaultTestimonialLayout != "" {
			kit.DefaultTestimonialLayout = prev.DefaultTestimonialLayout
		} else {
			kit.DefaultTestimonialLayout = "bento"
		}
	}
	kit.WorkspaceID = workspaceID
	kit.UpdatedAt = time.Now().UTC()
	s.brandKits[workspaceID] = kit
	return kit, nil
}

func (s *MemoryStore) ListTestimonials(_ context.Context, workspaceID, status string) ([]models.Testimonial, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	if workspaceID == "" {
		workspaceID = DemoWorkspaceID
	}
	out := make([]models.Testimonial, 0)
	for _, t := range s.testimonials {
		if t.WorkspaceID != workspaceID {
			continue
		}
		if status != "" && string(t.Status) != status {
			continue
		}
		out = append(out, t)
	}
	sort.Slice(out, func(i, j int) bool {
		return out[i].CreatedAt.After(out[j].CreatedAt)
	})
	return out, nil
}

func (s *MemoryStore) CreateTestimonial(_ context.Context, t models.Testimonial) (models.Testimonial, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if t.ID == "" {
		t.ID = uuid.NewString()
	}
	if t.WorkspaceID == "" {
		t.WorkspaceID = DemoWorkspaceID
	}
	if t.Rating < 1 || t.Rating > 5 {
		t.Rating = 5
	}
	if t.Status == "" {
		t.Status = models.TestimonialPending
	}
	t.CreatedAt = time.Now().UTC()
	s.testimonials[t.ID] = t
	return t, nil
}

func (s *MemoryStore) UpdateTestimonialStatus(_ context.Context, workspaceID, id string, status models.TestimonialStatus) (models.Testimonial, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	t, ok := s.testimonials[id]
	if !ok || (workspaceID != "" && t.WorkspaceID != workspaceID) {
		return models.Testimonial{}, ErrNotFound
	}
	t.Status = status
	s.testimonials[id] = t
	return t, nil
}

func (s *MemoryStore) UpdateTestimonial(_ context.Context, workspaceID, id string, patch models.Testimonial) (models.Testimonial, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	t, ok := s.testimonials[id]
	if !ok || (workspaceID != "" && t.WorkspaceID != workspaceID) {
		return models.Testimonial{}, ErrNotFound
	}
	if strings.TrimSpace(patch.AuthorName) != "" {
		t.AuthorName = strings.TrimSpace(patch.AuthorName)
	}
	t.AuthorRole = strings.TrimSpace(patch.AuthorRole)
	t.AuthorCompany = strings.TrimSpace(patch.AuthorCompany)
	if patch.Rating >= 1 && patch.Rating <= 5 {
		t.Rating = patch.Rating
	}
	if strings.TrimSpace(patch.Content) != "" {
		t.Content = strings.TrimSpace(patch.Content)
	}
	s.testimonials[id] = t
	return t, nil
}

func (s *MemoryStore) DeleteTestimonial(_ context.Context, workspaceID, id string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	t, ok := s.testimonials[id]
	if !ok || (workspaceID != "" && t.WorkspaceID != workspaceID) {
		return ErrNotFound
	}
	delete(s.testimonials, id)
	return nil
}

func (s *MemoryStore) ListTours(_ context.Context, workspaceID string) ([]models.ProductTour, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	if workspaceID == "" {
		workspaceID = DemoWorkspaceID
	}
	var out []models.ProductTour
	for _, t := range s.tours {
		if t.WorkspaceID == workspaceID {
			out = append(out, t)
		}
	}
	sort.Slice(out, func(i, j int) bool {
		return out[i].CreatedAt.After(out[j].CreatedAt)
	})
	return out, nil
}

func (s *MemoryStore) GetTourByIDOrSlug(_ context.Context, idOrSlug string) (models.ProductTour, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	if t, ok := s.tours[idOrSlug]; ok {
		return t, nil
	}
	for _, t := range s.tours {
		if t.Slug == idOrSlug {
			return t, nil
		}
	}
	return models.ProductTour{}, ErrNotFound
}

func (s *MemoryStore) CreateTour(_ context.Context, tour models.ProductTour) (models.ProductTour, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if tour.ID == "" {
		tour.ID = uuid.NewString()
	}
	if tour.WorkspaceID == "" {
		tour.WorkspaceID = DemoWorkspaceID
	}
	if tour.Slug == "" {
		tour.Slug = slugify(tour.Title) + "-" + uuid.NewString()[:4]
	}
	if tour.FrameStyle == "" {
		tour.FrameStyle = models.FrameBrowser
	}
	tour.CreatedAt = time.Now().UTC()
	s.tours[tour.ID] = tour
	return tour, nil
}

func (s *MemoryStore) UpdateTour(_ context.Context, workspaceID, id string, patch models.ProductTour) (models.ProductTour, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	t, ok := s.tours[id]
	if !ok || (workspaceID != "" && t.WorkspaceID != workspaceID) {
		return models.ProductTour{}, ErrNotFound
	}
	if patch.Title != "" {
		t.Title = patch.Title
	}
	if patch.FrameStyle != "" {
		t.FrameStyle = patch.FrameStyle
	}
	if patch.Steps != nil {
		t.Steps = patch.Steps
	}
	s.tours[id] = t
	return t, nil
}

func (s *MemoryStore) DeleteTour(_ context.Context, workspaceID, id string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	t, ok := s.tours[id]
	if !ok || (workspaceID != "" && t.WorkspaceID != workspaceID) {
		return ErrNotFound
	}
	delete(s.tours, id)
	return nil
}

func (s *MemoryStore) ListShowcases3D(_ context.Context, workspaceID string) ([]models.Showcase3D, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	if workspaceID == "" {
		workspaceID = DemoWorkspaceID
	}
	var out []models.Showcase3D
	for _, sc := range s.showcases3D {
		if sc.WorkspaceID == workspaceID {
			out = append(out, sc)
		}
	}
	sort.Slice(out, func(i, j int) bool {
		return out[i].CreatedAt.After(out[j].CreatedAt)
	})
	return out, nil
}

func (s *MemoryStore) GetShowcase3DByIDOrSlug(_ context.Context, idOrSlug string) (models.Showcase3D, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	if sc, ok := s.showcases3D[idOrSlug]; ok {
		return sc, nil
	}
	for _, sc := range s.showcases3D {
		if sc.Slug == idOrSlug {
			return sc, nil
		}
	}
	return models.Showcase3D{}, ErrNotFound
}

func (s *MemoryStore) CreateShowcase3D(_ context.Context, sc models.Showcase3D) (models.Showcase3D, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if sc.ID == "" {
		sc.ID = uuid.NewString()
	}
	if sc.WorkspaceID == "" {
		sc.WorkspaceID = DemoWorkspaceID
	}
	if sc.Slug == "" {
		sc.Slug = slugify(sc.Title) + "-" + uuid.NewString()[:4]
	}
	if sc.Variant == "" {
		sc.Variant = models.VariantDarkPedestal
	}
	sc.CreatedAt = time.Now().UTC()
	s.showcases3D[sc.ID] = sc
	return sc, nil
}

func (s *MemoryStore) UpdateShowcase3D(_ context.Context, workspaceID, id string, patch models.Showcase3D) (models.Showcase3D, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	sc, ok := s.showcases3D[id]
	if !ok || (workspaceID != "" && sc.WorkspaceID != workspaceID) {
		return models.Showcase3D{}, ErrNotFound
	}
	if patch.Title != "" {
		sc.Title = patch.Title
	}
	if patch.ModelR2Key != "" {
		sc.ModelR2Key = patch.ModelR2Key
	}
	if patch.PosterR2Key != "" {
		sc.PosterR2Key = patch.PosterR2Key
	}
	if patch.Variant != "" {
		sc.Variant = patch.Variant
	}
	if patch.Hotspots != nil {
		sc.Hotspots = patch.Hotspots
	}
	if patch.ColorSwatches != nil {
		sc.ColorSwatches = patch.ColorSwatches
	}
	sc.BuyNowURL = patch.BuyNowURL
	sc.PriceLabel = patch.PriceLabel
	s.showcases3D[id] = sc
	return sc, nil
}

func (s *MemoryStore) DeleteShowcase3D(_ context.Context, workspaceID, id string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	sc, ok := s.showcases3D[id]
	if !ok || (workspaceID != "" && sc.WorkspaceID != workspaceID) {
		return ErrNotFound
	}
	delete(s.showcases3D, id)
	return nil
}

func (s *MemoryStore) GetSubscription(_ context.Context, workspaceID string) (models.Subscription, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	sub, ok := s.subscriptions[workspaceID]
	if !ok {
		return models.Subscription{}, ErrNotFound
	}
	return sub, nil
}

func (s *MemoryStore) UpsertSubscriptionAndPlan(_ context.Context, workspaceID, provider, providerSubID string, plan models.PlanTier, status string, periodEnd time.Time) (models.Subscription, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	ws, ok := s.workspaces[workspaceID]
	if !ok {
		return models.Subscription{}, ErrNotFound
	}
	if status == "active" {
		ws.PlanTier = plan
	} else if status == "canceled" {
		ws.PlanTier = models.PlanFree
	}
	s.workspaces[workspaceID] = ws

	sub, exists := s.subscriptions[workspaceID]
	if !exists {
		sub = models.Subscription{
			ID:          uuid.NewString(),
			WorkspaceID: workspaceID,
		}
	}
	sub.Provider = provider
	sub.ProviderSubID = providerSubID
	sub.PlanTier = plan
	sub.Status = status
	sub.CurrentPeriodEnd = periodEnd
	s.subscriptions[workspaceID] = sub
	return sub, nil
}

func (s *MemoryStore) ListVideoProjects(_ context.Context, workspaceID string) ([]models.VideoProject, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	if workspaceID == "" {
		workspaceID = DemoWorkspaceID
	}
	var out []models.VideoProject
	for _, vp := range s.videoProjects {
		if vp.WorkspaceID == workspaceID {
			out = append(out, vp)
		}
	}
	sort.Slice(out, func(i, j int) bool {
		return out[i].CreatedAt.After(out[j].CreatedAt)
	})
	return out, nil
}

func (s *MemoryStore) CreateVideoProject(_ context.Context, v models.VideoProject) (models.VideoProject, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if v.ID == "" {
		v.ID = uuid.NewString()
	}
	if v.WorkspaceID == "" {
		v.WorkspaceID = DemoWorkspaceID
	}
	if v.CaptionStyle == "" {
		v.CaptionStyle = models.CaptionBoldCenter
	}
	if v.AspectRatio == "" {
		v.AspectRatio = models.Aspect9x16
	}
	v.CreatedAt = time.Now().UTC()
	s.videoProjects[v.ID] = v
	return v, nil
}

func (s *MemoryStore) UpdateVideoProject(_ context.Context, workspaceID, id string, patch models.VideoProject) (models.VideoProject, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	vp, ok := s.videoProjects[id]
	if !ok || (workspaceID != "" && vp.WorkspaceID != workspaceID) {
		return models.VideoProject{}, ErrNotFound
	}
	if patch.Title != "" {
		vp.Title = patch.Title
	}
	if patch.TopicOrURL != "" {
		vp.TopicOrURL = patch.TopicOrURL
	}
	if patch.ScriptSegments != nil {
		vp.ScriptSegments = patch.ScriptSegments
	}
	if patch.CaptionStyle != "" {
		vp.CaptionStyle = patch.CaptionStyle
	}
	if patch.AspectRatio != "" {
		vp.AspectRatio = patch.AspectRatio
	}
	if patch.BgMediaR2Key != "" {
		vp.BgMediaR2Key = patch.BgMediaR2Key
	}
	if patch.AudioR2Key != "" {
		vp.AudioR2Key = patch.AudioR2Key
	}
	if patch.ExportedR2Key != "" {
		vp.ExportedR2Key = patch.ExportedR2Key
	}
	s.videoProjects[id] = vp
	return vp, nil
}

func (s *MemoryStore) GetVideoProjectByID(_ context.Context, id string) (models.VideoProject, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	vp, ok := s.videoProjects[id]
	if !ok {
		return models.VideoProject{}, ErrNotFound
	}
	return vp, nil
}

func (s *MemoryStore) DeleteVideoProject(_ context.Context, workspaceID, id string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	vp, ok := s.videoProjects[id]
	if !ok || (workspaceID != "" && vp.WorkspaceID != workspaceID) {
		return ErrNotFound
	}
	delete(s.videoProjects, id)
	return nil
}

func (s *MemoryStore) ListSocialDecks(_ context.Context, workspaceID string) ([]models.SocialDeck, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	if workspaceID == "" {
		workspaceID = DemoWorkspaceID
	}
	var out []models.SocialDeck
	for _, d := range s.socialDecks {
		if d.WorkspaceID == workspaceID {
			out = append(out, d)
		}
	}
	sort.Slice(out, func(i, j int) bool {
		return out[i].CreatedAt.After(out[j].CreatedAt)
	})
	return out, nil
}

func (s *MemoryStore) SaveSocialDeck(_ context.Context, deck models.SocialDeck) (models.SocialDeck, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if deck.ID == "" {
		deck.ID = uuid.NewString()
	} else if existing, ok := s.socialDecks[deck.ID]; ok && existing.WorkspaceID != deck.WorkspaceID && deck.WorkspaceID != "" {
		return models.SocialDeck{}, ErrNotFound
	}
	if deck.WorkspaceID == "" {
		deck.WorkspaceID = DemoWorkspaceID
	}
	if deck.CreatedAt.IsZero() {
		deck.CreatedAt = time.Now().UTC()
	}
	s.socialDecks[deck.ID] = deck
	return deck, nil
}

func (s *MemoryStore) DeleteSocialDeck(_ context.Context, workspaceID, id string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	d, ok := s.socialDecks[id]
	if !ok || (workspaceID != "" && d.WorkspaceID != workspaceID) {
		return ErrNotFound
	}
	delete(s.socialDecks, id)
	return nil
}

func (s *MemoryStore) GetSocialDeckByID(_ context.Context, id string) (models.SocialDeck, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	d, ok := s.socialDecks[id]
	if !ok {
		return models.SocialDeck{}, ErrNotFound
	}
	return d, nil
}

func (s *MemoryStore) RecordAnalyticsEvent(_ context.Context, workspaceID, widgetType, targetSlug, eventName string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.analytics = append(s.analytics, analyticsRecord{
		WorkspaceID: workspaceID,
		WidgetType:  widgetType,
		TargetSlug:  targetSlug,
		EventName:   eventName,
		CreatedAt:   time.Now().UTC(),
	})
	return nil
}

func (s *MemoryStore) GetAnalyticsSummary(_ context.Context, workspaceID string) (models.AnalyticsSummary, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	summary := models.AnalyticsSummary{
		Breakdown: []models.WidgetMetric{},
	}
	byWidget := make(map[string]*models.WidgetMetric)
	for _, ev := range s.analytics {
		if ev.WorkspaceID != workspaceID {
			continue
		}
		key := ev.WidgetType + "|" + ev.TargetSlug
		m, exists := byWidget[key]
		if !exists {
			m = &models.WidgetMetric{WidgetType: ev.WidgetType, TargetSlug: ev.TargetSlug}
			byWidget[key] = m
		}
		switch ev.EventName {
		case "view":
			summary.TotalViews++
			m.Views++
		case "play":
			summary.VideoPlays++
			m.Clicks++
		case "step_complete":
			summary.TourCompletions++
			m.Clicks++
		case "ar_open":
			summary.ArOpens++
			m.Clicks++
		case "cta_click":
			summary.CtaClicks++
			m.Clicks++
		}
	}
	for _, m := range byWidget {
		summary.Breakdown = append(summary.Breakdown, *m)
	}
	sort.Slice(summary.Breakdown, func(i, j int) bool {
		return summary.Breakdown[i].Views > summary.Breakdown[j].Views
	})
	return summary, nil
}

func (s *MemoryStore) GetMonthlyUsage(_ context.Context, workspaceID, eventType, periodYM string) (int, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return s.usageEvents[workspaceID+":"+eventType+":"+periodYM], nil
}

func (s *MemoryStore) IncrementMonthlyUsage(_ context.Context, workspaceID, eventType, periodYM string) (int, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	key := workspaceID + ":" + eventType + ":" + periodYM
	s.usageEvents[key]++
	return s.usageEvents[key], nil
}

func (s *MemoryStore) RecordWebhookEvent(_ context.Context, provider, eventType string, payload json.RawMessage) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.webhooks = append(s.webhooks, provider+":"+eventType+":"+string(payload))
	return nil
}

func slugify(s string) string {
	s = strings.ToLower(strings.TrimSpace(s))
	var b strings.Builder
	prevDash := false
	for _, r := range s {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			b.WriteRune(r)
			prevDash = false
		} else if !prevDash && b.Len() > 0 {
			b.WriteByte('-')
			prevDash = true
		}
	}
	res := strings.Trim(b.String(), "-")
	if res == "" {
		return "workspace"
	}
	return res
}
