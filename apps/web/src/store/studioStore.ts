import { create } from 'zustand';
import type {
  SocialAspectRatio,
  SocialSlide,
  SocialTemplateVariant,
  StudioRoute,
  TestimonialLayoutVariant,
} from '../types/showcraft';

interface StudioState {
  activeRoute: StudioRoute;
  setActiveRoute: (route: StudioRoute) => void;

  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;

  activeWorkspaceId: string;
  setActiveWorkspaceId: (id: string) => void;

  brandKitDirty: boolean;
  setBrandKitDirty: (dirty: boolean) => void;

  testimonialLayout: TestimonialLayoutVariant;
  setTestimonialLayout: (layout: TestimonialLayoutVariant) => void;

  socialSlides: SocialSlide[];
  activeSocialDeckId: string | null;
  activeSocialDeckTitle: string;
  activeSocialSlideIndex: number;
  socialAspectRatio: SocialAspectRatio;
  autoContrast: boolean;
  setActiveSocialSlideIndex: (idx: number) => void;
  setSocialAspectRatio: (ratio: SocialAspectRatio) => void;
  setAutoContrast: (enabled: boolean) => void;
  loadSocialDeck: (id: string | null, title: string, aspectRatio: SocialAspectRatio, slides: SocialSlide[]) => void;
  updateSocialSlide: (idx: number, patch: Partial<SocialSlide>) => void;
  addSocialSlide: (template?: SocialTemplateVariant) => void;
  deleteSocialSlide: (idx: number) => void;
}

export const useStudioStore = create<StudioState>((set) => ({
  activeRoute: 'brand_kit',
  setActiveRoute: (activeRoute) => set({ activeRoute }),

  sidebarCollapsed: false,
  setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),

  activeWorkspaceId: '00000000-0000-0000-0000-000000000010',
  setActiveWorkspaceId: (activeWorkspaceId) => set({ activeWorkspaceId }),

  brandKitDirty: false,
  setBrandKitDirty: (brandKitDirty) => set({ brandKitDirty }),

  testimonialLayout: 'bento',
  setTestimonialLayout: (testimonialLayout) => set({ testimonialLayout }),

  socialSlides: [
    {
      id: 'sl-1',
      template: 'clean_saas',
      badge: 'Q4 BENCHMARK',
      headline: 'Interactive product proof converts 2.4x faster than static screenshots',
      body: 'High-intent B2B buyers expect hands-on product tours and verified customer stories before booking a sales call.',
      metricValue: '2.4×',
      metricLabel: 'Demo conversion lift',
      ctaText: 'Read the report',
    },
    {
      id: 'sl-2',
      template: 'metric_highlight',
      badge: 'CUSTOMER IMPACT',
      headline: '38% higher pipeline velocity across enterprise funnels',
      body: 'Measured across 140 SaaS marketing teams embedding interactive customer walls and guided walkthroughs.',
      metricValue: '+38%',
      metricLabel: 'Enterprise pipeline lift',
      ctaText: 'See case study',
    },
    {
      id: 'sl-3',
      template: 'editorial_serif',
      badge: 'EDITORIAL',
      headline: 'Design consistency should never slow down your revenue team',
      body: 'Sync your Brand Kit once to ship carousels, customer walls, and interactive product demos in minutes.',
      metricValue: '20m',
      metricLabel: 'Weekly creative time',
      ctaText: 'Explore LuvioIQ',
    },
    {
      id: 'sl-4',
      template: 'minimal_quote',
      badge: 'CUSTOMER VOICE',
      headline: '“Our weekly LinkedIn creative turnaround dropped from eight hours to twenty minutes.”',
      body: 'Clara Lindqvist — Head of Content at NordicPay',
      metricValue: '5.0',
      metricLabel: 'Verified rating',
      ctaText: 'nordicpay.example',
    },
    {
      id: 'sl-5',
      template: 'split_product',
      badge: 'PRODUCT LAUNCH',
      headline: 'Ship interactive 3D & customer proof anywhere',
      body: 'Zero-conflict embeds engineered for modern marketing stacks, Shopify, Webflow, and custom React apps.',
      metricValue: '0ms',
      metricLabel: 'Layout conflict overhead',
      ctaText: 'Start free trial',
    },
  ],
  activeSocialDeckId: null,
  activeSocialDeckTitle: 'Product Launch Carousel',
  activeSocialSlideIndex: 0,
  socialAspectRatio: '1080x1350',
  autoContrast: true,
  setActiveSocialSlideIndex: (activeSocialSlideIndex) => set({ activeSocialSlideIndex }),
  setSocialAspectRatio: (socialAspectRatio) => set({ socialAspectRatio }),
  setAutoContrast: (autoContrast) => set({ autoContrast }),
  loadSocialDeck: (activeSocialDeckId, activeSocialDeckTitle, socialAspectRatio, socialSlides) =>
    set({
      activeSocialDeckId,
      activeSocialDeckTitle,
      socialAspectRatio,
      socialSlides,
      activeSocialSlideIndex: 0,
    }),
  updateSocialSlide: (idx, patch) =>
    set((s) => ({
      socialSlides: s.socialSlides.map((slide, i) =>
        i === idx ? { ...slide, ...patch } : slide,
      ),
    })),
  addSocialSlide: (template = 'clean_saas') =>
    set((s) => ({
      socialSlides: [
        ...s.socialSlides,
        {
          id: `sl-${Date.now()}`,
          template,
          badge: `SLIDE 0${s.socialSlides.length + 1}`,
          headline: 'Clear, measurable value for modern buyers',
          body: 'Customize this copy in the properties panel on the right.',
          metricValue: '+42%',
          metricLabel: 'Conversion rate',
          ctaText: 'Learn more',
        },
      ],
      activeSocialSlideIndex: s.socialSlides.length,
    })),
  deleteSocialSlide: (idx) =>
    set((s) => {
      if (s.socialSlides.length <= 1) return s;
      const next = s.socialSlides.filter((_, i) => i !== idx);
      return {
        socialSlides: next,
        activeSocialSlideIndex: Math.min(s.activeSocialSlideIndex, next.length - 1),
      };
    }),
}));
