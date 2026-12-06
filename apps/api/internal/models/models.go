package models

import (
	"time"
)

type PlanTier string

const (
	PlanFree   PlanTier = "free"
	PlanPro    PlanTier = "pro"
	PlanAgency PlanTier = "agency"
)

func PlanRank(tier PlanTier) int {
	switch tier {
	case PlanAgency:
		return 3
	case PlanPro:
		return 2
	default:
		return 1
	}
}

type PlanLimits struct {
	MaxTestimonials      int      `json:"maxTestimonials"` // -1 means unlimited
	MaxCarouselsMonth    int      `json:"maxCarouselsMonth"`
	MaxTours             int      `json:"maxTours"`
	Max3DModels          int      `json:"max3dModels"`
	MaxWorkspaces        int      `json:"maxWorkspaces"`
	MaxSeats             int      `json:"maxSeats"`
	MaxVideoExportsMonth int      `json:"maxVideoExportsMonth"`
	MaxGifExportsMonth   int      `json:"maxGifExportsMonth"`
	MaxSwatchesPerModel  int      `json:"maxSwatchesPerModel"`
	MaxCsvImportRows     int      `json:"maxCsvImportRows"`
	CanRemoveBadge       bool     `json:"canRemoveBadge"`
	CustomDomains        bool     `json:"customDomains"`
	AllowedLayouts       []string `json:"allowedLayouts"`
}

func LimitsForPlan(tier PlanTier) PlanLimits {
	switch tier {
	case PlanAgency:
		return PlanLimits{
			MaxTestimonials:      -1,
			MaxCarouselsMonth:    -1,
			MaxTours:             -1,
			Max3DModels:          -1,
			MaxWorkspaces:        -1,
			MaxSeats:             -1,
			MaxVideoExportsMonth: -1,
			MaxGifExportsMonth:   -1,
			MaxSwatchesPerModel:  -1,
			MaxCsvImportRows:     -1,
			CanRemoveBadge:       true,
			CustomDomains:        true,
			AllowedLayouts:       []string{"bento", "marquee", "masonry", "carousel", "minimal", "fomo"},
		}
	case PlanPro:
		return PlanLimits{
			MaxTestimonials:      -1,
			MaxCarouselsMonth:    -1,
			MaxTours:             15,
			Max3DModels:          12,
			MaxWorkspaces:        3,
			MaxSeats:             5,
			MaxVideoExportsMonth: 30,
			MaxGifExportsMonth:   -1,
			MaxSwatchesPerModel:  -1,
			MaxCsvImportRows:     -1,
			CanRemoveBadge:       true,
			CustomDomains:        false,
			AllowedLayouts:       []string{"bento", "marquee", "masonry", "carousel", "minimal", "fomo"},
		}
	default:
		return PlanLimits{
			MaxTestimonials:      25,
			MaxCarouselsMonth:    15,
			MaxTours:             3,
			Max3DModels:          2,
			MaxWorkspaces:        1,
			MaxSeats:             1,
			MaxVideoExportsMonth: 5,
			MaxGifExportsMonth:   5,
			MaxSwatchesPerModel:  2,
			MaxCsvImportRows:     50,
			CanRemoveBadge:       false,
			CustomDomains:        false,
			AllowedLayouts:       []string{"bento", "minimal", "marquee", "masonry", "carousel", "fomo"},
		}
	}
}

type User struct {
	ID           string    `json:"id"`
	Email        string    `json:"email"`
	PasswordHash string    `json:"-"`
	FullName     string    `json:"fullName"`
	CreatedAt    time.Time `json:"createdAt"`
}

type Workspace struct {
	ID             string     `json:"id"`
	OwnerID        string     `json:"ownerId"`
	Name           string     `json:"name"`
	Slug           string     `json:"slug"`
	PlanTier       PlanTier   `json:"planTier"`
	CustomDomain   string     `json:"customDomain,omitempty"`
	DomainVerified bool       `json:"domainVerified"`
	TrialEndsAt    *time.Time `json:"trialEndsAt,omitempty"`
	CreatedAt      time.Time  `json:"createdAt"`
}

type WorkspaceMember struct {
	ID          string    `json:"id"`
	WorkspaceID string    `json:"workspaceId"`
	UserID      string    `json:"userId,omitempty"`
	Email       string    `json:"email"`
	Role        string    `json:"role"`   // "owner" | "editor"
	Status      string    `json:"status"` // "active" | "invited"
	InviteToken string    `json:"-"`
	InvitedAt   time.Time `json:"invitedAt"`
}

type AcceptInviteRequest struct {
	Token string `json:"token"`
}

type BrandKit struct {
	ID                       string    `json:"id"`
	WorkspaceID              string    `json:"workspaceId"`
	WebsiteURL               string    `json:"websiteUrl"`
	PrimaryColor             string    `json:"primaryColor"`
	SecondaryColor           string    `json:"secondaryColor"`
	BgColor                  string    `json:"bgColor"`
	TextColor                string    `json:"textColor"`
	HeadingFont              string    `json:"headingFont"`
	BodyFont                 string    `json:"bodyFont"`
	LogoURL                  string    `json:"logoUrl"`
	DefaultTestimonialLayout string    `json:"defaultTestimonialLayout,omitempty"`
	UpdatedAt                time.Time `json:"updatedAt"`
}

type TestimonialStatus string

const (
	TestimonialPending  TestimonialStatus = "pending"
	TestimonialApproved TestimonialStatus = "approved"
)

type Testimonial struct {
	ID            string            `json:"id"`
	WorkspaceID   string            `json:"workspaceId"`
	AuthorName    string            `json:"authorName"`
	AuthorRole    string            `json:"authorRole"`
	AuthorCompany string            `json:"authorCompany"`
	Rating        int               `json:"rating"`
	Content       string            `json:"content"`
	VideoR2Key    string            `json:"videoR2Key"`
	AvatarR2Key   string            `json:"avatarR2Key"`
	VideoURL      string            `json:"videoUrl,omitempty"`
	AvatarURL     string            `json:"avatarUrl,omitempty"`
	Status        TestimonialStatus `json:"status"`
	CreatedAt     time.Time         `json:"createdAt"`
}

type TourFrameStyle string

const (
	FrameBrowser   TourFrameStyle = "browser"
	FrameMobile    TourFrameStyle = "mobile"
	FrameFrameless TourFrameStyle = "frameless"
	FrameChecklist TourFrameStyle = "checklist"
)

func ValidFrameStyle(fs TourFrameStyle) bool {
	switch fs {
	case FrameBrowser, FrameMobile, FrameFrameless, FrameChecklist:
		return true
	default:
		return false
	}
}

type BlurRegion struct {
	ID            string  `json:"id"`
	XPercent      float64 `json:"x_percent"`
	YPercent      float64 `json:"y_percent"`
	WidthPercent  float64 `json:"width_percent"`
	HeightPercent float64 `json:"height_percent"`
}

type TourStep struct {
	ID          string       `json:"id"`
	ImageR2Key  string       `json:"image_r2_key"`
	ImageURL    string       `json:"imageUrl,omitempty"`
	XPercent    float64      `json:"x_percent"`
	YPercent    float64      `json:"y_percent"`
	ZoomScale   float64      `json:"zoom_scale"`
	Title       string       `json:"title"`
	Description string       `json:"description"`
	CTAText     string       `json:"cta_text"`
	CTAURL      string       `json:"cta_url"`
	BlurRegions []BlurRegion `json:"blur_regions,omitempty"`
}

type ProductTour struct {
	ID          string         `json:"id"`
	WorkspaceID string         `json:"workspaceId"`
	Title       string         `json:"title"`
	Slug        string         `json:"slug"`
	FrameStyle  TourFrameStyle `json:"frame_style"`
	Steps       []TourStep     `json:"steps"`
	CreatedAt   time.Time      `json:"createdAt"`
}

type Showcase3DVariant string

const (
	VariantStudioLight    Showcase3DVariant = "studio_light"
	VariantDarkPedestal   Showcase3DVariant = "dark_pedestal"
	VariantSplitEcommerce Showcase3DVariant = "split_ecommerce"
)

func Valid3DVariant(v Showcase3DVariant) bool {
	switch v {
	case VariantStudioLight, VariantDarkPedestal, VariantSplitEcommerce:
		return true
	default:
		return false
	}
}

type Hotspot3D struct {
	Position string `json:"position"`
	Normal   string `json:"normal"`
	Label    string `json:"label"`
	Detail   string `json:"detail"`
}

type ColorSwatch3D struct {
	Name string `json:"name"`
	Hex  string `json:"hex"`
}

type Showcase3D struct {
	ID           string            `json:"id"`
	WorkspaceID  string            `json:"workspaceId"`
	Title        string            `json:"title"`
	Slug         string            `json:"slug"`
	ModelR2Key   string            `json:"model_r2_key"`
	PosterR2Key  string            `json:"poster_r2_key"`
	ModelURL     string            `json:"modelUrl,omitempty"`
	PosterURL    string            `json:"posterUrl,omitempty"`
	Variant      Showcase3DVariant `json:"variant"`
	Hotspots     []Hotspot3D       `json:"hotspots"`
	ColorSwatches []ColorSwatch3D  `json:"color_swatches"`
	BuyNowURL    string            `json:"buy_now_url"`
	PriceLabel   string            `json:"price_label"`
	CreatedAt    time.Time         `json:"createdAt"`
}

type VideoCaptionStyle string

const (
	CaptionBoldCenter  VideoCaptionStyle = "bold_center"
	CaptionMinimalBar  VideoCaptionStyle = "minimal_bar"
	CaptionSplitScreen VideoCaptionStyle = "split_screen"
	CaptionKenBurns    VideoCaptionStyle = "ken_burns"
)

func ValidCaptionStyle(s VideoCaptionStyle) bool {
	switch s {
	case CaptionBoldCenter, CaptionMinimalBar, CaptionSplitScreen, CaptionKenBurns:
		return true
	default:
		return false
	}
}

type VideoAspectRatio string

const (
	Aspect9x16 VideoAspectRatio = "9:16"
	Aspect1x1  VideoAspectRatio = "1:1"
)

func ValidVideoAspectRatio(r VideoAspectRatio) bool {
	return r == Aspect9x16 || r == Aspect1x1
}

type ScriptSegment struct {
	Text          string  `json:"text"`
	StartSec      float64 `json:"start_sec"`
	EndSec        float64 `json:"end_sec"`
	HighlightWord string  `json:"highlight_word"`
}

type VideoProject struct {
	ID             string            `json:"id"`
	WorkspaceID    string            `json:"workspaceId"`
	Title          string            `json:"title"`
	TopicOrURL     string            `json:"topic_or_url"`
	ScriptSegments []ScriptSegment   `json:"script_segments"`
	CaptionStyle   VideoCaptionStyle `json:"caption_style"`
	AspectRatio    VideoAspectRatio  `json:"aspect_ratio"`
	BgMediaR2Key   string            `json:"bg_media_r2_key"`
	BgMediaURL     string            `json:"bgMediaUrl,omitempty"`
	AudioR2Key     string            `json:"audio_r2_key"`
	AudioURL       string            `json:"audioUrl,omitempty"`
	ExportedR2Key  string            `json:"exported_r2_key"`
	ExportedURL    string            `json:"exportedUrl,omitempty"`
	CreatedAt      time.Time         `json:"createdAt"`
}

type SocialSlide struct {
	ID          string `json:"id"`
	Template    string `json:"template"`
	Badge       string `json:"badge"`
	Headline    string `json:"headline"`
	Body        string `json:"body"`
	MetricValue string `json:"metricValue"`
	MetricLabel string `json:"metricLabel"`
	CTAText     string `json:"ctaText"`
}

type SocialDeck struct {
	ID          string        `json:"id"`
	WorkspaceID string        `json:"workspaceId"`
	Title       string        `json:"title"`
	AspectRatio string        `json:"aspectRatio"`
	Slides      []SocialSlide `json:"slides"`
	CreatedAt   time.Time     `json:"createdAt"`
}

type ForgotPasswordRequest struct {
	Email string `json:"email"`
}

type ResetPasswordRequest struct {
	Token       string `json:"token"`
	NewPassword string `json:"newPassword"`
}

type CreateWorkspaceRequest struct {
	Name string `json:"name"`
}

type UpdateWorkspaceRequest struct {
	Name           string `json:"name,omitempty"`
	CustomDomain   string `json:"customDomain,omitempty"`
	DomainVerified *bool  `json:"domainVerified,omitempty"`
}

type AnalyticsEventRequest struct {
	WorkspaceSlug string `json:"workspaceSlug,omitempty"`
	WidgetType    string `json:"widgetType"`
	TargetSlug    string `json:"targetSlug"`
	EventName     string `json:"eventName"`
}

type WidgetMetric struct {
	WidgetType string `json:"widgetType"`
	TargetSlug string `json:"targetSlug"`
	Views      int    `json:"views"`
	Clicks     int    `json:"clicks"`
}

type AnalyticsSummary struct {
	TotalViews      int            `json:"totalViews"`
	VideoPlays      int            `json:"videoPlays"`
	TourCompletions int            `json:"tourCompletions"`
	ArOpens         int            `json:"arOpens"`
	CtaClicks       int            `json:"ctaClicks"`
	Breakdown       []WidgetMetric `json:"breakdown"`
}

type InviteMemberRequest struct {
	Email string `json:"email"`
	Role  string `json:"role,omitempty"`
}

type TrackUsageRequest struct {
	EventType string `json:"eventType"` // "carousel" | "gif" | "video"
}

type GenerateScriptRequest struct {
	Topic string `json:"topic"`
}

type GenerateScriptResponse struct {
	Title          string          `json:"title"`
	Topic          string          `json:"topic"`
	Provider       string          `json:"provider"`
	ScriptSegments []ScriptSegment `json:"script_segments"`
}

type Subscription struct {
	ID               string    `json:"id"`
	WorkspaceID      string    `json:"workspaceId"`
	Provider         string    `json:"provider"`
	ProviderSubID    string    `json:"providerSubId"`
	PlanTier         PlanTier  `json:"planTier"`
	Status           string    `json:"status"`
	CurrentPeriodEnd time.Time `json:"currentPeriodEnd"`
}

type BillingUsage struct {
	PlanTier           PlanTier      `json:"planTier"`
	Limits             PlanLimits    `json:"limits"`
	Subscription       *Subscription `json:"subscription,omitempty"`
	TrialEndsAt        *time.Time    `json:"trialEndsAt,omitempty"`
	TrialActive        bool          `json:"trialActive"`
	TrialExpired       bool          `json:"trialExpired"`
	TrialDaysRemaining int           `json:"trialDaysRemaining"`
	Testimonials       int           `json:"testimonials"`
	CarouselsUsed      int           `json:"carouselsUsed"`
	ProductTours       int           `json:"productTours"`
	Models3D           int           `json:"models3d"`
	GifExportsUsed     int           `json:"gifExportsUsed"`
	VideoExportsUsed   int           `json:"videoExportsUsed"`
	WorkspacesOwned    int           `json:"workspacesOwned"`
	MembersCount       int           `json:"membersCount"`
}

type CheckoutRequest struct {
	Plan         PlanTier `json:"plan"`
	Currency     string   `json:"currency,omitempty"`     // "USD"
	BillingCycle string   `json:"billingCycle,omitempty"` // "monthly" | "annual"
}

type CheckoutResponse struct {
	Provider       string `json:"provider"` // "razorpay"
	CheckoutURL    string `json:"checkoutUrl,omitempty"`
	SubscriptionID string `json:"subscriptionId,omitempty"`
	KeyID          string `json:"keyId,omitempty"`
	Mode           string `json:"mode"` // "live" | "sandbox"
}

type EmbedPayload struct {
	Workspace     *Workspace    `json:"workspace,omitempty"`
	BrandKit      BrandKit      `json:"brandKit"`
	Testimonials  []Testimonial `json:"testimonials,omitempty"`
	Tour          *ProductTour  `json:"tour,omitempty"`
	Showcase3D    *Showcase3D   `json:"showcase3d,omitempty"`
	SocialDeck    *SocialDeck   `json:"socialDeck,omitempty"`
	Video         *VideoProject `json:"video,omitempty"`
	PlanTier      PlanTier      `json:"plan_tier"`
	ShowPoweredBy bool          `json:"showPoweredBy"`
}

type PresignRequest struct {
	FileName    string `json:"fileName"`
	ContentType string `json:"contentType"`
	StudioType  string `json:"studioType"`
}

type PresignResponse struct {
	UploadURL string `json:"uploadUrl"`
	PublicURL string `json:"publicUrl"`
	ObjectKey string `json:"objectKey"`
	Mode      string `json:"mode"`
}

type ScrapeBrandRequest struct {
	URL string `json:"url"`
}

type RegisterRequest struct {
	Email         string `json:"email"`
	Password      string `json:"password"`
	FullName      string `json:"fullName"`
	WorkspaceName string `json:"workspaceName"`
}

type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type AuthResponse struct {
	User       User        `json:"user"`
	Workspace  Workspace   `json:"workspace"`
	Workspaces []Workspace `json:"workspaces"`
}
