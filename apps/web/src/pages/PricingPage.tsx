import { useState } from 'react';
import {
  ArrowRight,
  Box,
  Check,
  ChevronDown,
  Crown,
  Film,
  Layers,
  MessageSquareQuote,
  Minus,
  MousePointerClick,
  Sparkles,
  Zap,
} from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { useSitePreferences } from '../providers/SitePreferencesProvider';

interface PricingPageProps {
  onNavigate: (path: string) => void;
}

type PlanKey = 'starter' | 'pro' | 'ultimate';
type FeatureValue = string | boolean;

interface PlanCardConfig {
  key: PlanKey;
  name: string;
  badge?: string;
  tagline: string;
  monthlyUsd: number;
  annualUsd: number;
  introLabel: string;
  highlight?: boolean;
  features: Array<{ text: string; pill?: boolean }>;
}

const PLAN_CARDS: PlanCardConfig[] = [
  {
    key: 'starter',
    name: 'Starter',
    tagline: 'For solo founders launching social proof and interactive product guides.',
    monthlyUsd: 25,
    annualUsd: 19,
    introLabel: 'Included in Starter:',
    features: [
      { text: '25 written & 30s video testimonials', pill: true },
      { text: '1 Branded Collector link + 50-row CSV import' },
      { text: 'Bento Grid & Minimal site embeds' },
      { text: '3 Interactive Product Tours (5 GIFs/mo)' },
      { text: '2 3D Product Showcases (2 swatches each)' },
      { text: '15 Social Carousels + 5 MP4 video reels/mo' },
      { text: '1 Brand Kit synced across studios' },
    ],
  },
  {
    key: 'pro',
    name: 'Pro',
    badge: 'Best Value',
    tagline: 'For growing SaaS & e-commerce teams scaling conversion across channels.',
    monthlyUsd: 39,
    annualUsd: 29,
    introLabel: 'Everything in Starter, plus:',
    highlight: true,
    features: [
      { text: 'Unlimited testimonials & CSV imports', pill: true },
      { text: 'All 6 embed layouts + FOMO Toast popup', pill: true },
      { text: '15 Product Tours + Privacy Blur + Unlimited GIFs' },
      { text: '12 3D & AR Models + Scan-to-AR QR codes', pill: true },
      { text: 'Unlimited Social Carousels & Bulk CSV ZIPs' },
      { text: '30 vertical 9:16 HD MP4 video reels/mo' },
      { text: 'White-label embeds (No LuvioIQ badge)', pill: true },
      { text: '3 Brand Kits · 5 team seats · Priority support' },
    ],
  },
  {
    key: 'ultimate',
    name: 'Ultimate',
    badge: 'All Tools Unlimited',
    tagline: 'Every studio unlocked with unlimited quotas, custom domains & seats.',
    monthlyUsd: 69,
    annualUsd: 45,
    introLabel: 'Everything in Pro, unlocked & unlimited:',
    features: [
      { text: 'Unlimited Product Tours & Privacy Blur', pill: true },
      { text: 'Unlimited 3D & AR models & finish swatches', pill: true },
      { text: 'Unlimited 9:16 HD MP4 video reel exports', pill: true },
      { text: 'Unlimited Brand Kits & Client Workspaces', pill: true },
      { text: 'Custom Domain embeds & collector links' },
      { text: 'Unlimited team seats & collaboration' },
      { text: 'Front-of-the-queue VIP support' },
    ],
  },
];

interface ComparisonCategory {
  id: string;
  label: string;
  icon: typeof Box;
  rows: Array<{
    feature: string;
    starter: FeatureValue;
    pro: FeatureValue;
    ultimate: FeatureValue;
  }>;
}

const COMPARISON_MATRIX: ComparisonCategory[] = [
  {
    id: 'testimonials',
    label: 'Testimonials & Social Proof',
    icon: MessageSquareQuote,
    rows: [
      {
        feature: 'Text & 30s Webcam Video Reviews',
        starter: 'Up to 25',
        pro: 'Unlimited',
        ultimate: 'Unlimited',
      },
      {
        feature: 'Branded Collector Portal Links',
        starter: '1 link',
        pro: '3 links',
        ultimate: 'Unlimited',
      },
      {
        feature: 'CSV / Spreadsheet Bulk Review Import',
        starter: '50 rows / import',
        pro: 'Unlimited rows',
        ultimate: 'Unlimited rows',
      },
      {
        feature: 'Showcase Layouts (Bento, Marquee, Masonry, Carousel)',
        starter: 'Bento & Minimal',
        pro: 'All 6 Layouts',
        ultimate: 'All 6 Layouts',
      },
      {
        feature: 'Live Bottom-Left FOMO Toast Popup',
        starter: false,
        pro: true,
        ultimate: true,
      },
    ],
  },
  {
    id: 'tours',
    label: 'Interactive Product Tours',
    icon: MousePointerClick,
    rows: [
      {
        feature: 'Active Pan & Zoom Walkthroughs',
        starter: '3 tours',
        pro: '15 tours',
        ultimate: 'Unlimited',
      },
      {
        feature: 'Drag-to-Blur Sensitive Info Redaction',
        starter: false,
        pro: true,
        ultimate: true,
      },
      {
        feature: 'Looping Animated GIF Exports',
        starter: '5 / month',
        pro: 'Unlimited',
        ultimate: 'Unlimited',
      },
      {
        feature: 'Browser, Mobile, Frameless & Checklist Frames',
        starter: true,
        pro: true,
        ultimate: true,
      },
    ],
  },
  {
    id: '3d',
    label: '3D & AR Product Viewer',
    icon: Box,
    rows: [
      {
        feature: 'Interactive 3D Product Showcases (.glb / .gltf)',
        starter: '2 models',
        pro: '12 models',
        ultimate: 'Unlimited',
      },
      {
        feature: 'Live Material Color Swatches per Model',
        starter: '2 swatches',
        pro: '5 swatches',
        ultimate: 'Unlimited',
      },
      {
        feature: 'Scan-to-AR QR Code + Split Storefront Buy Card',
        starter: false,
        pro: true,
        ultimate: true,
      },
    ],
  },
  {
    id: 'social_video',
    label: 'Social Studio & Short-Form Video Reels',
    icon: Film,
    rows: [
      {
        feature: 'LinkedIn Carousels & High-Res PNG / PDF Export',
        starter: '15 / month',
        pro: 'Unlimited',
        ultimate: 'Unlimited',
      },
      {
        feature: 'Batch CSV Ad Generator (ZIP Download)',
        starter: '10 rows / batch',
        pro: 'Unlimited',
        ultimate: 'Unlimited',
      },
      {
        feature: '9:16 Vertical Video Reels & Timed Captions (MP4)',
        starter: '5 exports / mo',
        pro: '30 exports / mo',
        ultimate: 'Unlimited HD MP4',
      },
    ],
  },
  {
    id: 'brand_team',
    label: 'Brand Kit, Embeds & Workspaces',
    icon: Layers,
    rows: [
      {
        feature: 'Synced Brand Kits & Theme Extraction',
        starter: '1 Brand Kit',
        pro: '3 Brand Kits',
        ultimate: 'Unlimited',
      },
      {
        feature: 'Remove LuvioIQ Branding (White-Label Embeds)',
        starter: false,
        pro: true,
        ultimate: true,
      },
      {
        feature: 'Custom Domain Embeds & Collector URLs',
        starter: false,
        pro: false,
        ultimate: true,
      },
      {
        feature: 'Team Seats & Priority Support',
        starter: '1 seat · Standard',
        pro: '5 seats · Priority',
        ultimate: 'Unlimited · VIP queue',
      },
    ],
  },
];

const FAQS = [
  {
    q: 'How does the 3-day free trial work?',
    a: 'Every LuvioIQ plan—Starter, Pro, and Ultimate—includes a full-access 3-day free trial so you can test testimonials, interactive tours, 3D & AR models, social carousels, and video reels on your own site before billing begins.',
  },
  {
    q: 'Is there a forever-free or custom Enterprise tier?',
    a: 'No. We offer three straightforward plans (Starter, Pro, and Ultimate) with a 3-day free trial on each. Every tool and workspace quota becomes completely unlimited on the Ultimate plan with zero custom sales calls.',
  },
  {
    q: 'What unlocks when upgrading from Starter to Pro or Ultimate?',
    a: 'Pro unlocks unlimited testimonials, CSV imports, FOMO Toast popups, privacy blur masking, unlimited tour GIFs, Scan-to-AR QR codes, white-label embeds, and 3 Brand Kits. Ultimate lifts all remaining caps across tours, 3D models, video reels, team seats, and custom domains.',
  },
  {
    q: 'Can I switch between monthly and annual billing anytime?',
    a: 'Yes. You can switch between monthly ($25 / $39 / $69) and annual ($19 / $29 / $45) billing or upgrade/downgrade tiers right inside Workspace Billing settings.',
  },
  {
    q: 'What payment methods are accepted?',
    a: 'All plans are billed in USD ($) with major credit and debit cards. Start any plan with a 3-day free trial and cancel anytime before day 3.',
  },
  {
    q: 'Will LuvioIQ widgets clash with my Shopify, Webflow, or WordPress theme?',
    a: 'No. Every LuvioIQ embed isolates its own typography, buttons, and spacing so it adapts cleanly inside any store or landing page layout.',
  },
];

function renderMatrixCell(value: FeatureValue, isDark: boolean) {
  if (value === true) {
    return (
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
        <Check className="h-3.5 w-3.5" />
      </span>
    );
  }
  if (value === false) {
    return (
      <span
        className={`inline-flex h-5 w-5 items-center justify-center rounded-full ${
          isDark ? 'text-zinc-600' : 'text-zinc-300'
        }`}
      >
        <Minus className="h-3.5 w-3.5" />
      </span>
    );
  }
  const isUnlimited = value.toLowerCase().includes('unlimited');
  return (
    <span
      className={`text-xs font-semibold ${
        isUnlimited
          ? isDark
            ? 'text-emerald-400'
            : 'text-emerald-700'
          : isDark
            ? 'text-zinc-200'
            : 'text-zinc-800'
      }`}
    >
      {value}
    </span>
  );
}

export default function PricingPage({ onNavigate }: PricingPageProps) {
  const { theme, t } = useSitePreferences();
  const isDark = theme === 'dark';

  const [annual, setAnnual] = useState(true);
  const [mobileMatrixPlan, setMobileMatrixPlan] = useState<PlanKey>('pro');
  const [diffOnly, setDiffOnly] = useState(false);
  const [collapsedCats, setCollapsedCats] = useState<Record<string, boolean>>({});
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const headingColor = isDark ? 'text-white' : 'text-zinc-950';
  const mutedText = isDark ? 'text-zinc-400' : 'text-zinc-600';
  const cardBg = isDark ? 'border-white/10 bg-[#121624]' : 'border-stone-200 bg-white';

  const toggleCategory = (id: string) => {
    setCollapsedCats((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <PublicLayout currentPath="/pricing" onNavigate={onNavigate}>
      {/* =====================================================================
          HERO, BILLING TOGGLE & 3-TIER PRICING CARDS
      ====================================================================== */}
      <section
        className={`relative overflow-hidden border-b ${
          isDark
            ? 'border-white/[0.08] bg-[#0B0D14] bg-arch-grid'
            : 'border-stone-200/90 bg-[#FAF9F6] bg-arch-grid-light'
        }`}
      >
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b ${
            isDark ? 'from-[#5B5FEF]/15' : 'from-indigo-500/8'
          } via-transparent to-transparent`}
        />

        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-20 sm:pt-16">
          <div className="mx-auto max-w-2xl text-center">
            <div
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-wider ${
                isDark
                  ? 'border-[#5B5FEF]/40 bg-[#5B5FEF]/15 text-indigo-300'
                  : 'border-indigo-200 bg-indigo-50 text-[#5B5FEF]'
              }`}
            >
              <Zap className="h-3 w-3" />
              3-Day Free Trial · Full Studio Access
            </div>

            <h1
              className={`mt-4 text-3xl font-extrabold tracking-[-0.03em] sm:text-5xl sm:leading-[1.06] ${headingColor}`}
            >
              {t('pricing.title')}{' '}
              <span className="font-editorial font-normal italic tracking-normal text-[#5B5FEF] sm:text-[1.1em]">
                {t('pricing.titleAccent')}
              </span>{' '}
              for every stage
            </h1>
            <p className={`mx-auto mt-3.5 max-w-xl text-sm leading-relaxed ${mutedText}`}>
              Start any plan with a 3-day free trial—no forever-free restrictions or Enterprise calls.
              Switch to Ultimate anytime for unlimited tools and seats.
            </p>

            {/* Interactive Billing Cadence Switch */}
            <div className="mt-8 flex justify-center">
              <div
                className={`inline-flex items-center gap-2.5 rounded-full border px-4 py-2 text-xs font-medium shadow-sm ${
                  isDark ? 'border-white/10 bg-[#121624]' : 'border-stone-200 bg-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setAnnual(false)}
                  className={`transition ${
                    !annual
                      ? isDark
                        ? 'font-semibold text-white'
                        : 'font-semibold text-zinc-950'
                      : mutedText
                  }`}
                >
                  {t('pricing.monthly')}
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={annual}
                  aria-label="Toggle annual billing"
                  onClick={() => setAnnual((v) => !v)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
                    annual ? 'bg-[#5B5FEF]' : isDark ? 'bg-zinc-700' : 'bg-stone-300'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
                      annual ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => setAnnual(true)}
                  className={`inline-flex items-center gap-1.5 transition ${
                    annual
                      ? isDark
                        ? 'font-semibold text-white'
                        : 'font-semibold text-zinc-950'
                      : mutedText
                  }`}
                >
                  <span>{t('pricing.annual')}</span>
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-500">
                    Save 35%
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* 3-Card Pricing Grid (Starter | Pro | Ultimate) */}
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3 md:items-stretch">
            {PLAN_CARDS.map((plan) => {
              const displayPrice = `$${annual ? plan.annualUsd : plan.monthlyUsd}`;
              const annualTotalUsd = plan.annualUsd * 12;
              const annualSavingsUsd = (plan.monthlyUsd - plan.annualUsd) * 12;

              return (
                <div
                  key={plan.key}
                  className={`hover-lift-card relative flex flex-col justify-between rounded-2xl border p-6 pt-7 sm:p-7 ${
                    plan.highlight
                      ? isDark
                        ? 'border-[#5B5FEF] bg-[#14192B] shadow-2xl shadow-indigo-500/15 ring-1 ring-[#5B5FEF]/50'
                        : 'border-[#5B5FEF] bg-white shadow-2xl shadow-indigo-500/10 ring-2 ring-[#5B5FEF]/20'
                      : plan.key === 'ultimate'
                        ? isDark
                          ? 'border-emerald-500/35 bg-[#121624] shadow-xl'
                          : 'border-emerald-300 bg-white shadow-xl'
                        : `${cardBg} shadow-lg`
                  }`}
                >
                  {plan.badge && (
                    <span
                      className={`absolute -top-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow-md ${
                        plan.highlight
                          ? 'bg-[#5B5FEF] text-white'
                          : 'bg-emerald-600 text-white'
                      }`}
                    >
                      {plan.highlight ? (
                        <Crown className="h-3 w-3" />
                      ) : (
                        <Sparkles className="h-3 w-3" />
                      )}
                      {plan.badge}
                    </span>
                  )}

                  <div>
                    <div className="flex items-center justify-between">
                      <h2 className={`text-lg font-bold ${headingColor}`}>{plan.name}</h2>
                      {annual && (
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-500">
                          Save ${annualSavingsUsd}/yr
                        </span>
                      )}
                    </div>

                    <div key={`${annual}`} className="animate-panel-enter mt-4">
                      <div className="flex items-baseline gap-1.5">
                        <span className={`text-4xl font-extrabold tracking-tight ${headingColor}`}>
                          {displayPrice}
                        </span>
                        <span className={`text-xs font-medium ${mutedText}`}>
                          {t('pricing.perMonth')}
                        </span>
                      </div>
                      <div className={`mt-1 text-[11px] ${mutedText}`}>
                        {annual
                          ? `$${annualTotalUsd} billed annually`
                          : 'Billed monthly · Cancel anytime'}
                      </div>
                    </div>

                    <p className={`mt-3 text-xs leading-relaxed ${mutedText}`}>{plan.tagline}</p>

                    <div
                      className={`mt-5 border-t pt-4 ${
                        isDark ? 'border-white/10' : 'border-stone-200'
                      }`}
                    >
                      <div className={`mb-3 text-[11px] font-semibold ${headingColor}`}>
                        {plan.introLabel}
                      </div>
                      <ul className="space-y-2.5 text-xs">
                        {plan.features.map((feat) => (
                          <li key={feat.text} className="flex items-start gap-2.5">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                            <span
                              className={
                                feat.pill
                                  ? `rounded px-1.5 py-0.5 font-semibold ${
                                      isDark
                                        ? 'bg-[#5B5FEF]/20 text-indigo-200'
                                        : 'bg-indigo-50 text-[#4F46E5]'
                                    }`
                                  : isDark
                                    ? 'text-zinc-300'
                                    : 'text-zinc-700'
                              }
                            >
                              {feat.text}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="mt-7">
                    <button
                      type="button"
                      onClick={() => {
                        const planTier =
                          plan.key === 'starter'
                            ? 'free'
                            : plan.key === 'ultimate'
                              ? 'agency'
                              : 'pro';
                        try {
                          sessionStorage.setItem(
                            'luvioiq_pending_checkout',
                            JSON.stringify({
                              plan: planTier,
                              cycle: annual ? 'annual' : 'monthly',
                              currency: 'USD',
                            }),
                          );
                        } catch {
                          // ignore storage errors
                        }
                        onNavigate('/signup');
                      }}
                      className={`group inline-flex w-full items-center justify-center gap-1.5 rounded-full py-3 text-xs font-semibold transition-all duration-200 ${
                        plan.highlight
                          ? 'bg-[#5B5FEF] text-white shadow-lg shadow-indigo-500/25 hover:bg-[#4F46E5]'
                          : isDark
                            ? 'border border-white/15 bg-white/10 text-white hover:bg-white/15'
                            : 'bg-zinc-950 text-white hover:bg-zinc-800'
                      }`}
                    >
                      <span>Start 3-day free trial</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </button>
                    <div className={`mt-2 text-center text-[10px] ${mutedText}`}>
                      3-day free trial · Cancel anytime
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          DYNAMIC FEATURE UNLOCK & COMPARISON MATRIX (Mobile + Desktop Responsive)
      ====================================================================== */}
      <section
        className={`border-b py-16 sm:py-20 ${
          isDark ? 'border-white/[0.08] bg-[#0F131F]' : 'border-stone-200/90 bg-white'
        }`}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#6366F1]">
                Feature Unlock Matrix
              </div>
              <h2 className={`mt-1 text-2xl font-bold tracking-tight sm:text-3xl ${headingColor}`}>
                Compare Starter, Pro &amp; Ultimate
              </h2>
            </div>

            {/* Filter Differences Only */}
            <div
              className={`inline-flex rounded-full border p-1 text-xs ${
                isDark ? 'border-white/10 bg-[#0B0D14]' : 'border-stone-200 bg-stone-100'
              }`}
            >
              <button
                type="button"
                onClick={() => setDiffOnly(false)}
                className={`rounded-full px-3.5 py-1.5 font-medium transition ${
                  !diffOnly
                    ? 'bg-[#5B5FEF] text-white'
                    : isDark
                      ? 'text-zinc-400 hover:text-white'
                      : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                All Features
              </button>
              <button
                type="button"
                onClick={() => setDiffOnly(true)}
                className={`rounded-full px-3.5 py-1.5 font-medium transition ${
                  diffOnly
                    ? 'bg-[#5B5FEF] text-white'
                    : isDark
                      ? 'text-zinc-400 hover:text-white'
                      : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                Differences Only
              </button>
            </div>
          </div>

          {/* Mobile Plan Switcher Tabs (<md screens only) */}
          <div className="mt-6 grid grid-cols-3 gap-2 md:hidden">
            {PLAN_CARDS.map((p) => {
              const pPrice = `$${annual ? p.annualUsd : p.monthlyUsd}`;
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setMobileMatrixPlan(p.key)}
                  className={`rounded-xl border px-3 py-2.5 text-center transition ${
                    mobileMatrixPlan === p.key
                      ? 'border-[#5B5FEF] bg-[#5B5FEF] text-white shadow-sm'
                      : isDark
                        ? 'border-white/10 bg-[#121624] text-zinc-300'
                        : 'border-stone-200 bg-stone-50 text-zinc-700'
                  }`}
                >
                  <div className="text-xs font-bold">{p.name}</div>
                  <div className="text-[11px] opacity-85">{pPrice}/mo</div>
                </button>
              );
            })}
          </div>

          {/* Responsive Matrix Container */}
          <div
            className={`mt-6 overflow-hidden rounded-2xl border ${
              isDark ? 'border-white/10 bg-[#0B0D14]' : 'border-stone-200 bg-white shadow-sm'
            }`}
          >
            {/* Desktop Sticky Header */}
            <div
              className={`hidden grid-cols-12 border-b px-5 py-4 text-xs md:grid ${
                isDark ? 'border-white/10 bg-[#141827]' : 'border-stone-200 bg-[#FAF9F6]'
              }`}
            >
              <div className={`col-span-6 font-semibold ${mutedText}`}>Studios &amp; Limits</div>
              {PLAN_CARDS.map((p) => {
                const pPrice = `$${annual ? p.annualUsd : p.monthlyUsd}`;
                return (
                  <div key={p.key} className="col-span-2 text-center">
                    <div className={`font-bold ${headingColor}`}>{p.name}</div>
                    <div className="text-[11px] font-semibold text-[#5B5FEF]">{pPrice}/mo</div>
                  </div>
                );
              })}
            </div>

            {COMPARISON_MATRIX.map((cat) => {
              const Icon = cat.icon;
              const visibleRows = diffOnly
                ? cat.rows.filter((r) => !(r.starter === r.pro && r.pro === r.ultimate))
                : cat.rows;
              if (visibleRows.length === 0) return null;
              const isCollapsed = Boolean(collapsedCats[cat.id]);

              return (
                <div
                  key={cat.id}
                  className={`border-b last:border-b-0 ${
                    isDark ? 'border-white/10' : 'border-stone-200'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={`flex w-full items-center justify-between px-5 py-3.5 text-left transition ${
                      isDark
                        ? 'bg-[#121624]/80 hover:bg-[#161B2C]'
                        : 'bg-stone-50/90 hover:bg-stone-100/70'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 text-xs font-bold">
                      <Icon className="h-4 w-4 text-[#5B5FEF]" />
                      <span className={headingColor}>{cat.label}</span>
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-zinc-400 transition-transform duration-200 ${
                        isCollapsed ? '-rotate-90' : ''
                      }`}
                    />
                  </button>

                  {!isCollapsed && (
                    <div className={`divide-y ${isDark ? 'divide-white/[0.06]' : 'divide-stone-100'}`}>
                      {visibleRows.map((row) => (
                        <div
                          key={row.feature}
                          className="grid grid-cols-12 items-center px-5 py-3 text-xs"
                        >
                          <div
                            className={`col-span-8 pr-3 md:col-span-6 ${
                              isDark ? 'text-zinc-200' : 'text-zinc-800'
                            }`}
                          >
                            {row.feature}
                          </div>

                          {/* Mobile Single-Selected Tier Column */}
                          <div className="col-span-4 text-right md:hidden">
                            {renderMatrixCell(row[mobileMatrixPlan], isDark)}
                          </div>

                          {/* Desktop 3-Column Tier Values */}
                          <div className="hidden text-center md:col-span-2 md:block">
                            {renderMatrixCell(row.starter, isDark)}
                          </div>
                          <div className="hidden text-center md:col-span-2 md:block">
                            {renderMatrixCell(row.pro, isDark)}
                          </div>
                          <div className="hidden text-center md:col-span-2 md:block">
                            {renderMatrixCell(row.ultimate, isDark)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Matrix Bottom Action Footer */}
            <div
              className={`grid grid-cols-1 gap-3 border-t p-5 md:grid-cols-12 md:items-center ${
                isDark ? 'border-white/10 bg-[#141827]/70' : 'border-stone-200 bg-[#FAF9F6]'
              }`}
            >
              <div className={`text-xs md:col-span-6 ${mutedText}`}>
                Every tier begins with a full 3-day free trial. Upgrade to Ultimate anytime for unlimited tools.
              </div>
              <div className="md:hidden">
                <button
                  type="button"
                  onClick={() => onNavigate('/signup')}
                  className="w-full rounded-full bg-[#5B5FEF] py-2.5 text-xs font-semibold text-white"
                >
                  Start {PLAN_CARDS.find((c) => c.key === mobileMatrixPlan)?.name} 3-day trial
                </button>
              </div>
              {PLAN_CARDS.map((p) => (
                <div key={p.key} className="hidden md:col-span-2 md:block">
                  <button
                    type="button"
                    onClick={() => onNavigate('/signup')}
                    className={`w-full rounded-full py-2 text-[11px] font-semibold transition ${
                      p.highlight
                        ? 'bg-[#5B5FEF] text-white hover:bg-[#4F46E5]'
                        : isDark
                          ? 'border border-white/15 bg-white/10 text-white hover:bg-white/15'
                          : 'bg-zinc-950 text-white hover:bg-zinc-800'
                    }`}
                  >
                    Start 3-day trial
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          FAQ ACCORDION & BOTTOM CONVERSION BANNER
      ====================================================================== */}
      <section className={isDark ? 'bg-[#0B0D14] py-16 sm:py-20' : 'bg-[#FAF9F6] py-16 sm:py-20'}>
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className={`text-center text-2xl font-bold tracking-tight ${headingColor}`}>
            {t('pricing.faqTitle')}
          </h2>
          <div
            className={`mt-6 divide-y rounded-2xl border ${
              isDark
                ? 'divide-white/10 border-white/10 bg-[#121624]'
                : 'divide-stone-200 border-stone-200 bg-white shadow-sm'
            }`}
          >
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className={`flex w-full items-center justify-between px-5 py-4 text-left text-xs font-semibold ${
                      isDark ? 'text-zinc-100' : 'text-zinc-950'
                    }`}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#5B5FEF]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className={`px-5 pb-4 text-xs leading-relaxed ${mutedText}`}>{item.a}</div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Bottom Trial CTA Card */}
          <div
            className={`mt-14 rounded-2xl border p-8 text-center shadow-xl ${
              isDark
                ? 'border-[#5B5FEF]/40 bg-gradient-to-br from-[#5B5FEF]/20 to-[#121624]'
                : 'border-indigo-200 bg-gradient-to-br from-indigo-50 to-white'
            }`}
          >
            <h3 className={`text-xl font-bold tracking-tight sm:text-2xl ${headingColor}`}>
              Try all 5 LuvioIQ studios free for 3 days
            </h3>
            <p className={`mx-auto mt-2 max-w-md text-xs leading-relaxed ${mutedText}`}>
              Collect customer proof, build guided tours, launch 3D &amp; AR showcases, and generate
              social campaigns from one Brand Kit.
            </p>
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => onNavigate('/signup')}
                className="group inline-flex items-center gap-2 rounded-full bg-[#5B5FEF] px-6 py-3 text-xs font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-[#4F46E5]"
              >
                <span>Start 3-day free trial</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
