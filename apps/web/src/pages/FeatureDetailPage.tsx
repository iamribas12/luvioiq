import { ArrowRight, Check } from 'lucide-react';
import { ModuleSubsectionBand } from '../components/ModuleSubsectionBand';
import { PublicLayout } from '../components/PublicLayout';
import {
  BrandKitEngineDemo,
  EmbedSandboxDemo,
  InteractiveTourDemo,
  SocialCarouselDemo,
  TestimonialsWallDemo,
  ThreeDShowcaseDemo,
  VideoReelDemo,
} from '../components/StudioDemos';
import {
  useSitePreferences,
  type TranslationKey,
} from '../providers/SitePreferencesProvider';

interface FeatureDetailPageProps {
  slug: string;
  onNavigate: (path: string) => void;
}

const FEATURE_CONTENT: Record<
  string,
  {
    pillKey: TranslationKey;
    title: string;
    subtitle: string;
    bullets: string[];
    demoHint: string;
    secondaryAction?: { label: string; path: string };
  }
> = {
  testimonials: {
    pillKey: 'studio.testimonials',
    title: 'Customer Testimonials & Wall of Love',
    subtitle:
      'Collect written reviews and 30-second video clips from a branded link, import spreadsheets in bulk, and publish across 6 responsive layouts including FOMO Toast.',
    bullets: [
      'Hosted review link with webcam recording and retake controls',
      'Instant spreadsheet import for customer names, roles, companies, and ratings',
      'Six showcase layouts: Bento Grid, Marquee, Masonry, Carousel, Minimal & FOMO Toast',
      'Theme-safe styling that never clashes with Shopify, Webflow, or WordPress designs',
    ],
    demoHint: 'Toggle between Wall of Love grid and FOMO Toast popup below',
    secondaryAction: { label: 'Open Live Collector Form', path: '/collect/acme-cloud' },
  },
  social: {
    pillKey: 'studio.social',
    title: 'Social Studio for Carousels & Batch Ads',
    subtitle:
      'Design multi-slide LinkedIn carousels and upload spreadsheets to generate dozens of on-brand PNG creatives synced to your Brand Kit.',
    bullets: [
      'Five templates: Editorial Serif, Clean SaaS, Split Product, Minimal Quote, Metric Highlight',
      'Bulk generator turns every spreadsheet row into a downloadable PNG ZIP pack',
      'Automatic readable contrast checks across your brand backgrounds',
      'One-click switching across 1080×1350, 1080×1080, and 1200×628 ad sizes',
    ],
    demoHint: 'Switch creative layouts cleanly inside the preview card',
  },
  tours: {
    pillKey: 'studio.tours',
    title: 'Interactive Product Tours',
    subtitle:
      'Convert high-intent visitors with pan-and-zoom walkthroughs, drag-to-blur privacy masking, and one-click animated GIF exports.',
    bullets: [
      'Click anywhere on a product screen to pin numbered interactive steps',
      'Drag privacy blur boxes over customer emails, account info, and revenue numbers',
      'Instant animated GIF export for sales emails, onboarding docs, and product updates',
      'Smart tooltips inside Browser, Mobile, Frameless, or Checklist frames',
    ],
    demoHint: 'Click numbered hotspot pins (1–3) or step controls to pan and zoom live',
  },
  '3d': {
    pillKey: 'studio.3d',
    title: '3D & AR Product Showcase',
    subtitle:
      'Let shoppers rotate interactive 3D products, switch live finish colors, inspect detail pins, and scan QR codes to preview items in mobile AR.',
    bullets: [
      'Fast direct upload for 3D product models with clickable feature callout pins',
      '2–5 clickable finish swatches that update the product color live',
      'Automatic Scan-to-AR QR code linking shoppers straight to iPhone and Android AR view',
      'Split Storefront layout pairing interactive 3D spin with a direct Buy Now button',
    ],
    demoHint: 'Click finish color swatches or surface pins on the hardware preview',
    secondaryAction: { label: 'Open Live 3D AR View', path: '/view/3d/studio-headphones' },
  },
  video: {
    pillKey: 'studio.video',
    title: 'Short-Form Video Studio',
    subtitle:
      'Turn launch notes into timed 30-second vertical reels with highlighted captions, voiceover previews, and instant 1080×1920 MP4 downloads.',
    bullets: [
      'Structured 30-second video script generator with per-scene timing',
      'Four caption presets: Bold Center, Minimal Bar, Split Screen, and Ken Burns',
      'Built-in voiceover preview plus custom MP3 or WAV music upload',
      'Instant HD rendering — export crisp 1080×1920 MP4 reels with zero waiting',
    ],
    demoHint: 'Preview Bold Center and Minimal Bar caption presets live',
  },
  'brand-kit': {
    pillKey: 'dropdown.brandKit',
    title: 'Brand Kit Extraction & Design System Sync',
    subtitle:
      'Enter your website link once and LuvioIQ pulls your brand colors, Google Fonts, and readable contrast across every studio automatically.',
    bullets: [
      'Automatic brand color & font extraction straight from your live website',
      'One-click brand styling pushed across Testimonials, Tours, 3D & Social studios',
      'Built-in contrast warnings to keep badges and headlines easy to read',
      'Dedicated workspaces for agencies managing separate client brand identities',
    ],
    demoHint: 'Switch website presets above to preview real-time Brand Kit synchronization',
  },
  embeds: {
    pillKey: 'dropdown.embeds',
    title: 'Theme-Safe Website Embeds',
    subtitle:
      'Add one lightweight script to Shopify, Webflow, WordPress, Framer, or Carrd with automatic mobile scaling and zero theme conflicts.',
    bullets: [
      'Protected styling ensures host website designs never break buttons or spacing',
      'Responsive sizing adapts smoothly from compact sidebars to full-width sections',
      'Automatically applies your workspace Brand Kit colors and typography',
      'Supports testimonials, FOMO toast popups, interactive tours, and 3D AR viewers',
    ],
    demoHint: 'Switch embed widget types and preview Desktop vs. Mobile responsiveness',
  },
};

const FEATURE_KEYS: Record<string, { titleKey: TranslationKey; descKey: TranslationKey }> = {
  testimonials: { titleKey: 'dropdown.fomo', descKey: 'dropdown.fomoDesc' },
  social: { titleKey: 'dropdown.social', descKey: 'dropdown.socialDesc' },
  tours: { titleKey: 'dropdown.tours', descKey: 'dropdown.toursDesc' },
  '3d': { titleKey: 'dropdown.3d', descKey: 'dropdown.3dDesc' },
  video: { titleKey: 'dropdown.video', descKey: 'dropdown.videoDesc' },
  'brand-kit': { titleKey: 'dropdown.brandKit', descKey: 'dropdown.brandKitDesc' },
  embeds: { titleKey: 'dropdown.embeds', descKey: 'dropdown.embedsDesc' },
};

export default function FeatureDetailPage({ slug, onNavigate }: FeatureDetailPageProps) {
  const { theme, lang, t } = useSitePreferences();
  const isDark = theme === 'dark';

  const activeKey = FEATURE_CONTENT[slug] ? slug : 'testimonials';
  const data = FEATURE_CONTENT[activeKey];
  const localeKeys = FEATURE_KEYS[activeKey];

  const headingColor = isDark ? 'text-white' : 'text-slate-950';
  const bodyColor = isDark ? 'text-zinc-300' : 'text-slate-600';

  return (
    <PublicLayout currentPath={`/features/${activeKey}`} onNavigate={onNavigate}>
      <section
        className={`relative overflow-hidden py-14 sm:py-20 ${
          isDark ? 'bg-[#0B0D14] bg-arch-grid' : 'bg-[#F8FAFC] bg-arch-grid-light'
        }`}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-[#5B5FEF]/10 via-transparent to-transparent" />

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <div
            key={activeKey}
            className="animate-panel-enter grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center"
          >
            {/* Left Copy & Checklist */}
            <div className="lg:col-span-5">
              <div className="inline-flex items-center rounded-full border border-[#5B5FEF]/40 bg-[#5B5FEF]/10 px-3 py-1 text-[11px] font-semibold text-[#6366F1]">
                {t(data.pillKey)}
              </div>
              <h1 className={`mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl ${headingColor}`}>
                {lang === 'en' ? data.title : t(localeKeys.titleKey)}
              </h1>
              <p className={`mt-3 text-sm leading-relaxed ${bodyColor}`}>
                {lang === 'en' ? data.subtitle : t(localeKeys.descKey)}
              </p>

              <ul className="mt-7 space-y-3">
                {data.bullets.map((b) => (
                  <li
                    key={b}
                    className={`flex items-start gap-2.5 text-xs ${
                      isDark ? 'text-zinc-200' : 'text-slate-700'
                    }`}
                  >
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-500">
                      <Check className="h-3 w-3" />
                    </span>
                    <span className="leading-relaxed">{b}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('/signup')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#5B5FEF] px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-[#4F46E5]"
                >
                  {t('hero.ctaPrimary')}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(data.secondaryAction ? data.secondaryAction.path : '/pricing')
                  }
                  className={`rounded-lg border px-5 py-2.5 text-xs font-medium transition ${
                    isDark
                      ? 'border-white/15 bg-[#121521] text-zinc-200 hover:border-white/30'
                      : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'
                  }`}
                >
                  {data.secondaryAction ? data.secondaryAction.label : t('feature.comparePlans')}
                </button>
              </div>
            </div>

            {/* Right Interactive Live Studio Demo */}
            <div className="lg:col-span-7">
              <div
                className={`rounded-2xl border p-3 shadow-2xl sm:p-4 ${
                  isDark
                    ? 'border-white/10 bg-[#121521]/90'
                    : 'border-slate-200 bg-white shadow-slate-900/10'
                }`}
              >
                {activeKey === 'tours' && <InteractiveTourDemo />}
                {activeKey === 'testimonials' && <TestimonialsWallDemo />}
                {activeKey === 'social' && <SocialCarouselDemo />}
                {activeKey === '3d' && <ThreeDShowcaseDemo />}
                {activeKey === 'video' && <VideoReelDemo />}
                {activeKey === 'brand-kit' && <BrandKitEngineDemo />}
                {activeKey === 'embeds' && <EmbedSandboxDemo />}
                <p
                  className={`mt-3 px-1 text-center text-[11px] ${
                    isDark ? 'text-zinc-400' : 'text-slate-500'
                  }`}
                >
                  {data.demoHint}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <ModuleSubsectionBand
        key={`band-${activeKey}`}
        threadSteps={[
          {
            step: t('thread.step1'),
            title: 'Pick Your Content',
            detail: data.bullets[0] ?? '',
          },
          {
            step: t('thread.step2'),
            title: 'Match Your Brand Kit',
            detail: data.bullets[1] ?? '',
          },
          {
            step: t('thread.step3'),
            title: 'Publish Anywhere or Download',
            detail: data.bullets[2] ?? '',
          },
        ]}
        elements={[
          {
            label: 'Responsive Storefront Display',
            token: 'Mobile & Desktop Ready',
            role: 'Automatically scales spacing, typography, and card grids cleanly across sidebars, product pages, and hero sections.',
          },
          {
            label: 'Automatic Brand Styling',
            token: 'Brand Kit Sync',
            role: 'Applies your workspace colors, surface tones, and fonts across every customer review, tour, and ad creative.',
          },
          {
            label: 'Smooth Buyer Controls',
            token: 'Interactive Experience',
            role: 'Lets visitors click tour steps, watch review clips, and rotate 3D finishes without clashing with your website theme.',
          },
        ]}
        specs={[
          { label: 'Preview Link', value: `/features/${activeKey}` },
          { label: 'Website Fit', value: 'Zero Theme Clashes' },
          { label: 'Export Formats', value: 'PNG, PDF, GIF & 9:16 Video' },
          { label: 'Compatible Sites', value: 'Shopify, Webflow, WordPress & Framer' },
        ]}
      />
    </PublicLayout>
  );
}
