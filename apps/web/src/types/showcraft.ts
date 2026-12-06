export type StudioRoute =
  | 'overview'
  | 'brand_kit'
  | 'testimonial'
  | 'social_studio'
  | 'product_tour'
  | '3d_ar'
  | 'video_studio'
  | 'billing';

export type StudioId =
  | '3d_ar'
  | 'testimonial'
  | 'product_tour'
  | 'faceless_reel'
  | 'carousel';

export type PlanTier = 'free' | 'pro' | 'agency';

export type TestimonialLayoutVariant =
  | 'bento'
  | 'marquee'
  | 'masonry'
  | 'carousel'
  | 'minimal'
  | 'fomo';

export type SocialTemplateVariant =
  | 'editorial_serif'
  | 'clean_saas'
  | 'split_product'
  | 'minimal_quote'
  | 'metric_highlight';

export type SocialAspectRatio = '1080x1350' | '1080x1080' | '1200x628';

export type TourFrameStyle = 'browser' | 'mobile' | 'frameless' | 'checklist';

export interface BlurRegion {
  id: string;
  x_percent: number;
  y_percent: number;
  width_percent: number;
  height_percent: number;
}

export interface TourStep {
  id: string;
  image_r2_key: string;
  imageUrl?: string;
  x_percent: number;
  y_percent: number;
  zoom_scale: number;
  title: string;
  description: string;
  cta_text: string;
  cta_url: string;
  blur_regions?: BlurRegion[];
}

export interface ProductTour {
  id: string;
  workspaceId: string;
  title: string;
  slug: string;
  frame_style: TourFrameStyle;
  steps: TourStep[];
  createdAt: string;
}

export type Showcase3DVariant = 'studio_light' | 'dark_pedestal' | 'split_ecommerce';

export interface Hotspot3D {
  position: string;
  normal: string;
  label: string;
  detail: string;
}

export interface ColorSwatch3D {
  name: string;
  hex: string;
}

export interface Showcase3D {
  id: string;
  workspaceId: string;
  title: string;
  slug: string;
  model_r2_key: string;
  poster_r2_key: string;
  modelUrl?: string;
  posterUrl?: string;
  variant: Showcase3DVariant;
  hotspots: Hotspot3D[];
  color_swatches?: ColorSwatch3D[];
  buy_now_url: string;
  price_label: string;
  createdAt: string;
}

export interface PlanLimits {
  maxTestimonials: number;
  maxCarouselsMonth: number;
  maxTours: number;
  max3dModels: number;
  maxWorkspaces: number;
  maxSeats: number;
  maxVideoExportsMonth: number;
  maxGifExportsMonth: number;
  maxSwatchesPerModel: number;
  maxCsvImportRows: number;
  canRemoveBadge: boolean;
  customDomains: boolean;
  allowedLayouts: string[];
}

export interface Subscription {
  id: string;
  workspaceId: string;
  provider: 'razorpay';
  providerSubId: string;
  planTier: PlanTier;
  status: 'active' | 'past_due' | 'canceled';
  currentPeriodEnd: string;
}

export interface BillingUsage {
  planTier: PlanTier;
  limits: PlanLimits;
  subscription?: Subscription;
  trialEndsAt?: string;
  trialActive?: boolean;
  trialExpired?: boolean;
  trialDaysRemaining?: number;
  testimonials: number;
  carouselsUsed: number;
  productTours: number;
  models3d: number;
  gifExportsUsed?: number;
  videoExportsUsed?: number;
  workspacesOwned?: number;
  membersCount?: number;
}

export interface WidgetMetric {
  widgetType: string;
  targetSlug: string;
  views: number;
  clicks: number;
}

export interface AnalyticsSummary {
  totalViews: number;
  videoPlays: number;
  tourCompletions: number;
  arOpens: number;
  ctaClicks: number;
  breakdown: WidgetMetric[];
}

export interface CheckoutResponse {
  provider: 'razorpay';
  checkoutUrl?: string;
  subscriptionId?: string;
  keyId?: string;
  mode: 'live' | 'sandbox';
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  createdAt: string;
}

export interface Workspace {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  planTier: PlanTier;
  customDomain?: string;
  domainVerified?: boolean;
  trialEndsAt?: string;
  createdAt: string;
}

export interface WorkspaceMember {
  id: string;
  workspaceId: string;
  userId?: string;
  email: string;
  role: 'owner' | 'editor';
  status: 'active' | 'invited';
  devInviteToken?: string;
  inviteUrl?: string;
  invitedAt: string;
}

export interface SocialDeck {
  id: string;
  workspaceId: string;
  title: string;
  aspectRatio: SocialAspectRatio;
  slides: SocialSlide[];
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  workspace: Workspace;
  workspaces: Workspace[];
}

export interface BrandKit {
  id: string;
  workspaceId: string;
  websiteUrl: string;
  primaryColor: string;
  secondaryColor: string;
  bgColor: string;
  textColor: string;
  headingFont: string;
  bodyFont: string;
  logoUrl: string;
  defaultTestimonialLayout?: TestimonialLayoutVariant;
  updatedAt: string;
}

export interface Testimonial {
  id: string;
  workspaceId: string;
  authorName: string;
  authorRole: string;
  authorCompany: string;
  rating: number;
  content: string;
  videoR2Key: string;
  avatarR2Key: string;
  videoUrl?: string;
  avatarUrl?: string;
  status: 'pending' | 'approved';
  createdAt: string;
}

export interface SocialSlide {
  id: string;
  template: SocialTemplateVariant;
  badge: string;
  headline: string;
  body: string;
  metricValue: string;
  metricLabel: string;
  ctaText: string;
}

export type VideoCaptionStyle = 'bold_center' | 'minimal_bar' | 'split_screen' | 'ken_burns';

export type VideoAspectRatio = '9:16' | '1:1';

export interface ScriptSegment {
  text: string;
  start_sec: number;
  end_sec: number;
  highlight_word: string;
}

export interface VideoProject {
  id: string;
  workspaceId: string;
  title: string;
  topic_or_url: string;
  script_segments: ScriptSegment[];
  caption_style: VideoCaptionStyle;
  aspect_ratio: VideoAspectRatio;
  bg_media_r2_key: string;
  bgMediaUrl?: string;
  audio_r2_key?: string;
  audioUrl?: string;
  exported_r2_key: string;
  exportedUrl?: string;
  createdAt: string;
}

export interface GenerateScriptResponse {
  title: string;
  topic: string;
  provider: string;
  script_segments: ScriptSegment[];
}

export interface WorkspaceOverviewData {
  planTier: PlanTier;
  limits: PlanLimits;
  trialActive: boolean;
  trialExpired: boolean;
  trialDaysRemaining: number;
  trialEndsAt?: string;
  analytics: AnalyticsSummary;
  counts: {
    testimonials: number;
    approvedTestimonials: number;
    tours: number;
    showcases3d: number;
    decks: number;
    videos: number;
    members: number;
  };
  recent: {
    testimonials: Testimonial[];
    tours: ProductTour[];
    showcases3d: Showcase3D[];
    decks: SocialDeck[];
    videos: VideoProject[];
  };
}

export interface FetchedReviewMetadata {
  source: string;
  authorName: string;
  authorRole: string;
  content: string;
  url: string;
}

export interface PresignResponse {
  uploadUrl: string;
  publicUrl: string;
  objectKey: string;
  mode: 'r2' | 'local' | 'mock';
}
