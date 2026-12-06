import { ArrowRight, Check } from 'lucide-react';
import { ModuleSubsectionBand } from '../components/ModuleSubsectionBand';
import { PublicLayout } from '../components/PublicLayout';
import {
  InteractiveTourDemo,
  SocialCarouselDemo,
  TestimonialsWallDemo,
  ThreeDShowcaseDemo,
} from '../components/StudioDemos';
import {
  useSitePreferences,
  type TranslationKey,
} from '../providers/SitePreferencesProvider';

interface SolutionsPageProps {
  slug: string;
  onNavigate: (path: string) => void;
}

const SOLUTIONS_CONTENT: Record<
  string,
  {
    pillLabel: string;
    eyebrow: string;
    title: string;
    subtitle: string;
    stats: Array<{ value: string; label: string }>;
    checklist: string[];
    primaryPath: string;
    primaryLabel: string;
  }
> = {
  saas: {
    pillLabel: 'B2B SaaS Growth',
    eyebrow: 'Solutions · SaaS Conversion',
    title: 'Turn landing page visitors into qualified demos before they book a call',
    subtitle:
      'Combine self-serve Product Tours, live FOMO social proof popups, and a Wall of Love embed synced to your exact Brand Kit.',
    stats: [
      { value: 'Instant', label: 'Smooth pan & zoom playback' },
      { value: 'GIF + Embed', label: 'Ready-to-share formats' },
      { value: '1 snippet', label: 'Theme-safe site install' },
    ],
    checklist: [
      'Embed guided pan-and-zoom walkthroughs directly on pricing and product pages',
      'Blur customer emails, private details, and revenue totals before publishing tours',
      'Display bottom-left verified FOMO notifications synced from approved testimonials',
    ],
    primaryPath: '/features/tours',
    primaryLabel: 'Explore Product Tours',
  },
  ecommerce: {
    pillLabel: 'E-Commerce & Hardware',
    eyebrow: 'Solutions · Retail & Physical Goods',
    title: 'Replace flat product photos with interactive 3D, live finishes & AR try-on',
    subtitle:
      'Let buyers rotate products live, switch finish colors in one tap, scan QR to view items in their room, and watch verified customer clips.',
    stats: [
      { value: '2–5', label: 'Live color finish swatches' },
      { value: 'Mobile AR', label: 'iOS & Android camera preview' },
      { value: 'QR Code', label: 'Instant phone handoff' },
    ],
    checklist: [
      'Display 3D product models with clickable detail callout pins',
      'Add 2–5 clickable color swatches that update product finishes live',
      'Show Scan-to-AR QR codes right inside desktop product pages',
    ],
    primaryPath: '/view/3d/studio-headphones',
    primaryLabel: 'Open Live 3D AR View',
  },
  agencies: {
    pillLabel: 'Agencies & Creative Teams',
    eyebrow: 'Solutions · Multi-Client Delivery',
    title: 'Run multiple client Brand Kits and batch-render ad decks in minutes',
    subtitle:
      'Onboard new client brands by importing their live website colors and fonts, then generate CSV batch social carousels and white-label embeds.',
    stats: [
      { value: 'Unlimited', label: 'Rows per CSV batch ZIP' },
      { value: 'High Contrast', label: 'Automatic legibility checks' },
      { value: '100%', label: 'Theme-safe site styling' },
    ],
    checklist: [
      'Switch dedicated client workspaces inside a unified Agency dashboard',
      'Upload campaign copy CSVs to export formatted 1080×1350 PNG packs cleanly',
      'Deliver white-label storefront widgets without LuvioIQ branding',
    ],
    primaryPath: '/features/brand-kit',
    primaryLabel: 'Explore Brand Kit Manager',
  },
  'customer-marketing': {
    pillLabel: 'Customer Marketing',
    eyebrow: 'Solutions · Advocacy & Social Proof',
    title: 'Collect customer video stories once and publish across every channel',
    subtitle:
      'Send a branded collector link, import existing spreadsheet quotes via CSV, showcase approved reviews on your site, and repurpose them into 9:16 social reels.',
    stats: [
      { value: '30 sec', label: 'Frictionless mobile video capture' },
      { value: '6 layouts', label: 'Bento, Marquee, FOMO & more' },
      { value: '1 queue', label: 'Unified review moderation' },
    ],
    checklist: [
      'Share custom /collect/:slug portals with camera recording and retake flow',
      'Bulk import historical reviews cleanly from CSV files in one click',
      'Turn standout quotes into vertical 9:16 reels with synced bold captions',
    ],
    primaryPath: '/collect/acme-cloud',
    primaryLabel: 'Open Collector Form',
  },
};

const SOLUTION_KEYS: Record<string, { titleKey: TranslationKey; descKey: TranslationKey }> = {
  saas: { titleKey: 'dropdown.saas', descKey: 'dropdown.saasDesc' },
  ecommerce: { titleKey: 'dropdown.ecommerce', descKey: 'dropdown.ecommerceDesc' },
  agencies: { titleKey: 'dropdown.agencies', descKey: 'dropdown.agenciesDesc' },
  'customer-marketing': {
    titleKey: 'dropdown.cmarketing',
    descKey: 'dropdown.cmarketingDesc',
  },
};

export default function SolutionsPage({ slug, onNavigate }: SolutionsPageProps) {
  const { theme, lang, t } = useSitePreferences();
  const isDark = theme === 'dark';

  const activeKey = SOLUTIONS_CONTENT[slug] ? slug : 'saas';
  const data = SOLUTIONS_CONTENT[activeKey];
  const localeKeys = SOLUTION_KEYS[activeKey];

  const headingColor = isDark ? 'text-white' : 'text-slate-950';
  const bodyColor = isDark ? 'text-zinc-300' : 'text-slate-600';

  return (
    <PublicLayout currentPath={`/solutions/${activeKey}`} onNavigate={onNavigate}>
      <section
        className={`relative overflow-hidden py-14 sm:py-20 ${
          isDark ? 'bg-[#0B0D14] bg-arch-grid' : 'bg-[#F8FAFC] bg-arch-grid-light'
        }`}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-[#5B5FEF]/12 via-transparent to-transparent" />

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <div
            key={activeKey}
            className="animate-panel-enter grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center"
          >
            <div className="lg:col-span-5">
              <span className="inline-flex items-center rounded-full border border-[#5B5FEF]/40 bg-[#5B5FEF]/10 px-3 py-1 text-[11px] font-semibold text-[#6366F1]">
                {t('nav.solutions')} · {t(localeKeys.titleKey)}
              </span>
              <h1 className={`mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl ${headingColor}`}>
                {lang === 'en' ? data.title : t(localeKeys.titleKey)}
              </h1>
              <p className={`mt-3 text-sm leading-relaxed ${bodyColor}`}>
                {lang === 'en' ? data.subtitle : t(localeKeys.descKey)}
              </p>

              {/* Proof Metrics Strip */}
              <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-2.5">
                {data.stats.map((st) => (
                  <div
                    key={st.label}
                    className={`rounded-xl border p-3 ${
                      isDark
                        ? 'border-white/10 bg-[#121521]'
                        : 'border-slate-200 bg-white shadow-sm'
                    }`}
                  >
                    <div className="text-base font-extrabold text-[#6366F1]">{st.value}</div>
                    <div
                      className={`mt-0.5 text-[10px] leading-tight ${
                        isDark ? 'text-zinc-400' : 'text-slate-500'
                      }`}
                    >
                      {st.label}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6">
                <div
                  className={`mb-2.5 text-[11px] font-bold uppercase tracking-wider ${
                    isDark ? 'text-zinc-400' : 'text-slate-500'
                  }`}
                >
                  {t('solutions.recommendedStack')}
                </div>
                <ul className="space-y-2.5">
                  {data.checklist.map((c) => (
                    <li
                      key={c}
                      className={`flex items-start gap-2.5 text-xs ${
                        isDark ? 'text-zinc-200' : 'text-slate-700'
                      }`}
                    >
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-500">
                        <Check className="h-3 w-3" />
                      </span>
                      <span className="leading-relaxed">{c}</span>
                    </li>
                  ))}
                </ul>
              </div>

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
                  onClick={() => onNavigate(data.primaryPath)}
                  className={`rounded-lg border px-5 py-2.5 text-xs font-medium transition ${
                    isDark
                      ? 'border-white/15 bg-[#121521] text-zinc-200 hover:border-white/30'
                      : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'
                  }`}
                >
                  {data.primaryLabel}
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div
                className={`rounded-2xl border p-3 shadow-2xl sm:p-4 ${
                  isDark
                    ? 'border-white/10 bg-[#121521]/90'
                    : 'border-slate-200 bg-white shadow-slate-900/10'
                }`}
              >
                {activeKey === 'saas' && <InteractiveTourDemo />}
                {activeKey === 'ecommerce' && <ThreeDShowcaseDemo />}
                {activeKey === 'agencies' && <SocialCarouselDemo />}
                {activeKey === 'customer-marketing' && <TestimonialsWallDemo />}
              </div>
            </div>
          </div>
        </div>
      </section>

      <ModuleSubsectionBand
        key={`sol-${activeKey}`}
        threadSteps={[
          {
            step: t('thread.step1'),
            title: 'Collect Proof & Walkthroughs',
            detail: data.checklist[0] ?? '',
          },
          {
            step: t('thread.step2'),
            title: 'Keep Every Brand Consistent',
            detail: data.checklist[1] ?? '',
          },
          {
            step: t('thread.step3'),
            title: 'Publish Across Storefronts & Social',
            detail: data.checklist[2] ?? '',
          },
        ]}
        elements={[
          {
            label: 'Fast Website Placement',
            token: 'One-Line Site Widget',
            role: 'Drop cleanly onto landing pages, product pages, and checkout flows without design clashes.',
          },
          {
            label: 'Recommended Studio',
            token: data.primaryLabel,
            role: 'Hands-on marketing flow built to help visitors convert faster with visual proof.',
          },
          {
            label: 'Readable Brand Contrast',
            token: 'Consistent Styling',
            role: 'Keeps badges, headlines, and buttons easy to read across every client brand or campaign.',
          },
        ]}
        specs={[
          { label: 'Marketing Focus', value: data.pillLabel },
          { label: 'Supported Stores', value: 'Shopify, Webflow, Framer & WordPress' },
          { label: 'Website Styling', value: 'Blends With Your Theme' },
          { label: 'Ready Exports', value: 'High-Res PNG, PDF, GIF & 9:16 Video' },
        ]}
      />
    </PublicLayout>
  );
}
