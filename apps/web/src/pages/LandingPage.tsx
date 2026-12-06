import { useState } from 'react';
import {
  ArrowRight,
  Box,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Cpu,
  Eye,
  EyeOff,
  Film,
  HardDriveUpload,
  Heart,
  Layers,
  MessageSquareQuote,
  MousePointerClick,
  Palette,
  Pause,
  Play,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Star,
} from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import {
  PLATFORMS,
  PLATFORM_GUIDES,
  PlatformLogoMark,
  buildEmbedSnippet,
  type EcosystemTab,
} from '../components/PlatformIntegrations';
import { Real3DViewer } from '../components/Real3DViewer';
import {
  AVATARS,
  AudioEqualizer,
  MiniQrPattern,
  StarsRow,
} from '../components/StudioDemos';
import {
  useSitePreferences,
  type TranslationKey,
} from '../providers/SitePreferencesProvider';

interface LandingPageProps {
  onNavigate: (path: string) => void;
}

type HeroStudioTab = 'testimonials' | 'social' | 'tours' | '3d' | 'video';
type ShowcaseRowId = 'collection' | 'inbox' | 'wall' | 'tours';
type BentoSubTab = 'elements' | 'thread' | 'specs';

const STUDIO_PILLS: Array<{
  id: HeroStudioTab;
  labelKey: TranslationKey;
  route: string;
  icon: typeof Heart;
}> = [
  { id: 'testimonials', labelKey: 'studio.testimonials', route: '/features/testimonials', icon: Heart },
  { id: 'social', labelKey: 'studio.social', route: '/features/social', icon: Layers },
  { id: 'tours', labelKey: 'studio.tours', route: '/features/tours', icon: MousePointerClick },
  { id: '3d', labelKey: 'studio.3d', route: '/features/3d', icon: Box },
  { id: 'video', labelKey: 'studio.video', route: '/features/video', icon: Film },
];

const HERO_SWATCHES = ['#5B5FEF', '#18181B', '#10B981', '#F59E0B'];

export default function LandingPage({ onNavigate }: LandingPageProps) {
  const { theme, t } = useSitePreferences();
  const isDark = theme === 'dark';

  const [heroStudio, setHeroStudio] = useState<HeroStudioTab>('testimonials');
  const [heroTourPin, setHeroTourPin] = useState(0);
  const [heroTourBlur, setHeroTourBlur] = useState(true);
  const [heroSocialMode, setHeroSocialMode] = useState<'metric' | 'editorial'>('metric');
  const [heroSocialSlide, setHeroSocialSlide] = useState(0);
  const [heroProofFilter, setHeroProofFilter] = useState<'all' | 'video' | 'written'>('all');
  const [heroFeaturedReviews, setHeroFeaturedReviews] = useState<Record<string, boolean>>({
    elena: true,
    jordan: true,
  });
  const [heroVideoSeg, setHeroVideoSeg] = useState(0);
  const [hero3dOrbit, setHero3dOrbit] = useState<number | undefined>(undefined);
  const [hero3dArOpen, setHero3dArOpen] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [band4VideoPlaying, setBand4VideoPlaying] = useState(false);
  const [heroSwatch, setHeroSwatch] = useState(HERO_SWATCHES[0]);
  const [collectionStars, setCollectionStars] = useState(5);
  const [collectionPrompt, setCollectionPrompt] = useState('Fast Setup');
  const [band4ApprovedIds, setBand4ApprovedIds] = useState<Record<string, boolean>>({
    elena: true,
    jordan: true,
    rohan: false,
  });
  const [band4TourBlur, setBand4TourBlur] = useState(true);

  const [activeCap, setActiveCap] = useState(0);
  const [ecosystemFilter, setEcosystemFilter] = useState<EcosystemTab>('all');
  const [selectedPlatform, setSelectedPlatform] = useState<string>('Shopify');
  const [integrationWidget, setIntegrationWidget] = useState<'testimonials' | 'tour' | '3d'>('testimonials');
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const [activeShowcaseRow, setActiveShowcaseRow] = useState<ShowcaseRowId>('wall');
  const [showcaseSubTab, setShowcaseSubTab] = useState<number>(0);

  const [bento3dTab, setBento3dTab] = useState<BentoSubTab>('elements');
  const [bentoTourTab, setBentoTourTab] = useState<BentoSubTab>('elements');
  const [activeOrbitNode, setActiveOrbitNode] = useState<string>('Swatches');
  const [tourBentoStep, setTourBentoStep] = useState(0);

  const activeStudioMeta = STUDIO_PILLS.find((s) => s.id === heroStudio) ?? STUDIO_PILLS[0];

  const capNodes = [
    {
      icon: Code2,
      titleKey: 'cap.1.title' as TranslationKey,
      subKey: 'cap.1.sub' as TranslationKey,
      pipeline: ['Brand Theme Sync', 'Clean Website Fit', 'Mobile-Ready Layout'],
      detail: 'Widgets preserve your storefront typography and layout without ever clashing with your website design.',
    },
    {
      icon: HardDriveUpload,
      titleKey: 'cap.2.title' as TranslationKey,
      subKey: 'cap.2.sub' as TranslationKey,
      pipeline: ['Fast Media Upload', 'Reliable Worldwide Delivery', 'Instant Storefront Load'],
      detail: 'Crisp screenshots, interactive 3D models, and customer video stories load smoothly for every visitor.',
    },
    {
      icon: Cpu,
      titleKey: 'cap.3.title' as TranslationKey,
      subKey: 'cap.3.sub' as TranslationKey,
      pipeline: ['Social Carousel PNGs', 'Looping Product GIFs', 'Vertical 9:16 Reels'],
      detail: 'Download campaign-ready social graphics, PDFs, GIFs, and vertical reels in seconds.',
    },
    {
      icon: Palette,
      titleKey: 'cap.4.title' as TranslationKey,
      subKey: 'cap.4.sub' as TranslationKey,
      pipeline: ['Website Style Importer', 'Readable Color Contrast', 'All-Studio Sync'],
      detail: 'One Brand Kit update keeps colors, fonts, and readable contrast aligned across every studio.',
    },
  ];

  const showcaseRows: Array<{
    id: ShowcaseRowId;
    title: string;
    subtitle: string;
    thread: [string, string, string];
    subTabs: [string, string];
  }> = [
    {
      id: 'collection',
      title: t('showcase.col.title'),
      subtitle: t('showcase.col.sub'),
      thread: ['Share your branded review link', 'Record 30s video or star rating', 'Approve from your inbox'],
      subTabs: ['Written Review', 'Video Story'],
    },
    {
      id: 'inbox',
      title: t('showcase.inbox.title'),
      subtitle: t('showcase.inbox.sub'),
      thread: ['Review new buyer submissions', 'Verify author & rating details', 'Feature on your website'],
      subTabs: ['Review Queue', 'Customer Import'],
    },
    {
      id: 'wall',
      title: t('showcase.wall.title'),
      subtitle: t('showcase.wall.sub'),
      thread: ['Choose Bento Grid or FOMO alert', 'Match your website Brand Kit', 'Add cleanly to any page'],
      subTabs: ['Review Grid', 'Buyer Popup'],
    },
    {
      id: 'tours',
      title: t('showcase.tour.title'),
      subtitle: t('showcase.tour.sub'),
      thread: ['Add clickable walkthrough steps', 'Blur sensitive customer info', 'Publish live or export GIF'],
      subTabs: ['Guided Steps', 'Privacy & GIF'],
    },
  ];

  const currentShowcaseMeta = showcaseRows.find((r) => r.id === activeShowcaseRow) ?? showcaseRows[2];

  const comparisonRows = [
    { category: t('roi.row1'), standalone: '$39/mo', showcraft: t('roi.included') },
    { category: t('roi.row2'), standalone: '$24/mo', showcraft: t('roi.included') },
    { category: t('roi.row3'), standalone: '$49/mo', showcraft: t('roi.included') },
    { category: t('roi.row4'), standalone: '$29/mo', showcraft: t('roi.included') },
    { category: t('roi.row5'), standalone: '$25/mo', showcraft: t('roi.included') },
  ];

  const bentoSteps = [
    { label: 'Step 1 of 3', prompt: 'Highlight key dashboard metrics with clickable step pins.' },
    { label: 'Step 2 of 3', prompt: 'Blur sensitive customer emails, accounts & numbers before sharing.' },
    { label: 'Step 3 of 3', prompt: 'Export animated onboarding GIFs or embed directly into docs.' },
  ];

  const activePlatformGuide = PLATFORM_GUIDES[selectedPlatform] ?? PLATFORM_GUIDES.Shopify;
  const embedTargetTag = activePlatformGuide.targetTag;
  const snippetPreview = buildEmbedSnippet({
    dataType: integrationWidget,
    slug: 'workspace-slug',
    target: embedTargetTag,
    layout: 'bento',
  });

  // Consistent editorial band isolation contrast alternation
  const bandPrimary = isDark ? 'bg-[#0B0D14]' : 'bg-[#FAF9F6]';
  const bandSecondary = isDark ? 'bg-[#0F131F]' : 'bg-white';
  const sectionBorder = isDark ? 'border-white/[0.08]' : 'border-stone-200/90';
  const headingColor = isDark ? 'text-white' : 'text-zinc-950';
  const mutedText = isDark ? 'text-zinc-400' : 'text-zinc-600';
  const cardContainer = isDark
    ? 'border-white/[0.08] bg-[#131826]/90 shadow-2xl shadow-black/30'
    : 'border-stone-200/90 bg-white shadow-xl shadow-stone-900/5';

  return (
    <PublicLayout currentPath="/" onNavigate={onNavigate}>
      {/* =====================================================================
          BAND 1: HERO & CONTEXTUAL STUDIO STAGE
      ====================================================================== */}
      <section
        className={`relative overflow-hidden border-b ${sectionBorder} ${bandPrimary} ${
          isDark ? 'bg-arch-grid' : 'bg-arch-grid-light'
        }`}
      >
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b ${
            isDark ? 'from-[#5B5FEF]/12' : 'from-amber-200/15'
          } via-transparent to-transparent`}
        />

        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-14 sm:px-6 sm:pt-16 lg:pb-24">
          <div className="mx-auto max-w-3xl text-center">
            <div
              className={`mb-4 text-[11px] font-semibold uppercase tracking-[0.18em] ${
                isDark ? 'text-indigo-300/80' : 'text-zinc-500'
              }`}
            >
              Turn customer proof &amp; product visuals into conversions
            </div>
            <h1
              className={`text-4xl font-extrabold tracking-[-0.03em] sm:text-6xl sm:leading-[1.05] ${headingColor}`}
            >
              {t('hero.line1')}
              <span
                className={`font-editorial mt-1 block font-normal italic tracking-normal sm:text-[1.12em] ${
                  isDark ? 'text-[#818CF8]' : 'text-[#5B5FEF]'
                }`}
              >
                {t('hero.line2')}
              </span>
            </h1>
            <p
              className={`mx-auto mt-5 max-w-2xl text-sm leading-relaxed sm:text-base ${
                isDark ? 'text-zinc-300' : 'text-zinc-600'
              }`}
            >
              {t('hero.subtitle')}
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/signup')}
                className={`group inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold shadow-lg transition-all duration-300 hover:-translate-y-0.5 ${
                  isDark
                    ? 'bg-[#5B5FEF] text-white shadow-indigo-500/25 hover:bg-[#4F46E5]'
                    : 'bg-zinc-950 text-white shadow-zinc-900/15 hover:bg-zinc-800'
                }`}
              >
                <span>{t('hero.ctaPrimary')}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/features/tours')}
                className={`inline-flex items-center gap-3 rounded-full border px-5 py-2.5 text-sm font-medium transition-all duration-300 hover:-translate-y-0.5 ${
                  isDark
                    ? 'border-white/15 bg-[#141724] text-white hover:border-white/30'
                    : 'border-stone-300 bg-white text-zinc-900 shadow-sm hover:border-zinc-950'
                }`}
              >
                <span>{t('hero.ctaDemo')}</span>
                <span className="flex -space-x-2">
                  {[AVATARS.elena, AVATARS.andrew, AVATARS.clara].map((src, idx) => (
                    <img
                      key={idx}
                      src={src}
                      alt="Product walkthrough guide"
                      className={`h-6 w-6 rounded-full object-cover ring-2 ${
                        isDark ? 'ring-[#141724]' : 'ring-white'
                      }`}
                    />
                  ))}
                </span>
              </button>
            </div>

            <div className={`mt-3 text-xs ${mutedText}`}>
              <button
                type="button"
                onClick={() => onNavigate('/pricing')}
                className={`font-medium underline-offset-4 hover:underline ${
                  isDark ? 'text-zinc-300' : 'text-slate-700'
                }`}
              >
                {t('hero.subPricing')}
              </button>
            </div>
          </div>

          {/* Interactive Studio Quick-Switcher Bar */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
            {STUDIO_PILLS.map((s) => {
              const Icon = s.icon;
              const active = heroStudio === s.id;
              return (
                <button
                  key={`pill-${s.id}`}
                  type="button"
                  onClick={() => setHeroStudio(s.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all duration-200 ${
                    active
                      ? isDark
                        ? 'border-[#5B5FEF] bg-[#5B5FEF]/20 text-white shadow-[0_0_16px_rgba(91,95,239,0.28)]'
                        : 'border-[#5B5FEF] bg-[#5B5FEF] text-white shadow-md shadow-indigo-500/20'
                      : isDark
                        ? 'border-white/10 bg-[#141724]/90 text-zinc-300 hover:border-white/25 hover:text-white'
                        : 'border-stone-200 bg-white text-zinc-700 shadow-sm hover:border-zinc-400'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t(s.labelKey)}</span>
                </button>
              );
            })}
          </div>

          {/* Balanced Interactive Workspace Stage */}
          <div className="relative mt-7 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-center">
            <div className="flex flex-col gap-5 sm:grid sm:grid-cols-2 lg:col-span-3 lg:flex lg:flex-col">
              <div className="hover-lift-card rounded-xl border border-stone-200/90 bg-white p-4 text-zinc-900 shadow-xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={AVATARS.andrew}
                      alt="Jordan Taylor"
                      className="h-8 w-8 rounded-full object-cover"
                    />
                    <div>
                      <div className="text-xs font-bold text-zinc-900">Jordan Taylor</div>
                      <div className="text-[10px] text-zinc-500">Growth Marketing · Lumina</div>
                    </div>
                  </div>
                  <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[9px] font-bold text-[#5B5FEF]">
                    5.0 ★
                  </span>
                </div>
                <div className="mt-2.5">
                  <StarsRow />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-zinc-700">
                  “<mark className="rounded bg-yellow-200/90 px-1 font-medium text-zinc-950">{t('hero.card1Quote')}</mark>”
                </p>
                <div className="mt-2.5 flex items-center justify-between border-t border-zinc-100 pt-2 text-[10px] text-zinc-400">
                  <span>lumina.shop</span>
                  <span className="font-semibold text-emerald-600">Published</span>
                </div>
              </div>

              <div className="group hover-lift-card relative overflow-hidden rounded-xl border border-stone-200/80 bg-zinc-900 shadow-xl">
                <img
                  src={AVATARS.justinVideo}
                  alt="Customer video story"
                  className="h-44 w-full object-cover opacity-90 transition-transform duration-500 ease-out group-hover:scale-105"
                />
                <span className="absolute right-2.5 top-2.5 rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur">
                  1:24 · HD Clip
                </span>
                <button
                  type="button"
                  onClick={() => setVideoPlaying((v) => !v)}
                  aria-label="Toggle customer video story"
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-[#5B5FEF] shadow-xl transition hover:scale-110"
                >
                  {videoPlaying ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="ml-0.5 h-4 w-4 fill-current" />
                  )}
                </button>
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent p-3">
                  {videoPlaying && (
                    <div className="mb-1.5 flex items-center gap-2 rounded-md bg-black/55 px-2 py-1 backdrop-blur">
                      <AudioEqualizer playing colorClass="bg-indigo-400" />
                      <span className="text-[9px] font-semibold text-indigo-200">
                        “1-click mobile capture!”
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold text-white">Alex Rivera</div>
                      <div className="text-[10px] text-zinc-300">{t('hero.card2Sub')}</div>
                    </div>
                    <StarsRow />
                  </div>
                </div>
              </div>
            </div>

            {/* Center Complete Dynamic Studio Workspace */}
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-zinc-200/90 bg-white text-zinc-900 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.45)]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50 px-3.5 py-2.5 sm:px-4">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  </div>
                  <div className="hidden rounded-md border border-zinc-200 bg-white px-3 py-1 text-[11px] font-medium text-zinc-500 sm:block">
                    app.luvioiq.com/{heroStudio}
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Live Studio
                  </span>
                </div>

                <div className="grid min-h-[332px] grid-cols-1 sm:grid-cols-12">
                  <div className="border-b border-zinc-100 bg-zinc-50/80 p-3 sm:col-span-4 sm:border-b-0 sm:border-r sm:p-3.5">
                    <div className="flex items-center gap-2 pb-2.5 text-xs font-bold text-zinc-900 sm:pb-3">
                      <img src="/luvio-mark.webp" alt="" className="h-4 w-4 object-contain" />
                      <span>LuvioIQ Studio</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-col sm:gap-1">
                      {STUDIO_PILLS.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setHeroStudio(s.id)}
                          className={`rounded-md px-2.5 py-1.5 text-left text-[11px] font-medium leading-snug transition ${
                            heroStudio === s.id
                              ? 'bg-indigo-50 font-semibold text-[#5B5FEF] shadow-sm'
                              : 'bg-white/70 text-zinc-600 hover:bg-zinc-100 sm:bg-transparent'
                          }`}
                        >
                          {t(s.labelKey)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div key={heroStudio} className="animate-panel-enter p-4 sm:col-span-8">
                    {heroStudio === 'testimonials' && (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
                          <div>
                            <h3 className="text-sm font-bold text-zinc-900">{t('hero.tabModeration')}</h3>
                            <div className="text-[10px] font-medium text-emerald-600">
                              {Object.values(heroFeaturedReviews).filter(Boolean).length} Featured on Storefront
                            </div>
                          </div>
                          <div className="inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-0.5 text-[10px]">
                            {(
                              [
                                { id: 'all', label: 'All' },
                                { id: 'video', label: 'Video' },
                                { id: 'written', label: 'Written' },
                              ] as const
                            ).map((f) => (
                              <button
                                key={f.id}
                                type="button"
                                onClick={() => setHeroProofFilter(f.id)}
                                className={`rounded px-2 py-0.5 font-medium transition ${
                                  heroProofFilter === f.id
                                    ? 'bg-[#5B5FEF] text-white'
                                    : 'text-zinc-500 hover:text-zinc-900'
                                }`}
                              >
                                {f.label}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="space-y-2">
                          {[
                            {
                              id: 'elena',
                              avatar: AVATARS.elena,
                              name: 'Elena Vance',
                              kind: 'video',
                              badge: 'Video · 0:52',
                              badgeClass: 'bg-indigo-50 text-[#5B5FEF]',
                              line: '“Clean video collector workflow without login friction.”',
                            },
                            {
                              id: 'jordan',
                              avatar: AVATARS.andrew,
                              name: 'Jordan Taylor',
                              kind: 'written',
                              badge: '5.0 ★ Review',
                              badgeClass: 'bg-emerald-50 text-emerald-700',
                              line: 'Featured on Wall of Love grid and pricing FOMO alert.',
                            },
                            {
                              id: 'rohan',
                              avatar: AVATARS.rohan,
                              name: 'Rohan Mehta',
                              kind: 'written',
                              badge: 'Imported Row',
                              badgeClass: 'bg-zinc-100 text-zinc-700',
                              line: 'Brought over cleanly from our existing review sheet.',
                            },
                            {
                              id: 'clara',
                              avatar: AVATARS.clara,
                              name: 'Clara Lind',
                              kind: 'written',
                              badge: 'Live on Site',
                              badgeClass: 'bg-sky-50 text-sky-700',
                              line: 'Blends into any website theme with zero design conflicts.',
                            },
                          ]
                            .filter((row) => heroProofFilter === 'all' || row.kind === heroProofFilter)
                            .map((row) => {
                              const isFeat = Boolean(heroFeaturedReviews[row.id]);
                              return (
                                <div
                                  key={row.id}
                                  className="flex items-start gap-2.5 rounded-xl border border-zinc-200/80 bg-gradient-to-br from-white to-zinc-50/80 p-2.5 shadow-sm transition hover:border-indigo-200 hover:shadow"
                                >
                                  <img
                                    src={row.avatar}
                                    alt={row.name}
                                    className="mt-0.5 h-8 w-8 shrink-0 rounded-full object-cover ring-2 ring-white shadow-sm"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                                      <span className="text-xs font-semibold text-zinc-900">
                                        {row.name}
                                      </span>
                                      <div className="flex items-center gap-1">
                                        <span
                                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${row.badgeClass}`}
                                        >
                                          {row.badge}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setHeroFeaturedReviews((prev) => ({
                                              ...prev,
                                              [row.id]: !prev[row.id],
                                            }))
                                          }
                                          aria-label={`Toggle feature for ${row.name}`}
                                          className={`rounded-full p-1 transition ${
                                            isFeat
                                              ? 'bg-rose-50 text-rose-600'
                                              : 'bg-zinc-100 text-zinc-400 hover:text-zinc-700'
                                          }`}
                                        >
                                          <Heart className={`h-3 w-3 ${isFeat ? 'fill-rose-500' : ''}`} />
                                        </button>
                                      </div>
                                    </div>
                                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-zinc-600 sm:line-clamp-1">
                                      {row.line}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                        </div>
                      </>
                    )}

                    {heroStudio === 'social' && (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-zinc-900">{t('hero.tabSocialTitle')}</h3>
                          <div className="inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-0.5 text-[10px]">
                            <button
                              type="button"
                              onClick={() => setHeroSocialMode('metric')}
                              className={`rounded px-2 py-0.5 font-medium ${
                                heroSocialMode === 'metric'
                                  ? 'bg-[#5B5FEF] text-white'
                                  : 'text-zinc-600'
                              }`}
                            >
                              Metric Highlight
                            </button>
                            <button
                              type="button"
                              onClick={() => setHeroSocialMode('editorial')}
                              className={`rounded px-2 py-0.5 font-medium ${
                                heroSocialMode === 'editorial'
                                  ? 'bg-[#5B5FEF] text-white'
                                  : 'text-zinc-600'
                              }`}
                            >
                              Editorial Serif
                            </button>
                          </div>
                        </div>
                        {(() => {
                          const slides = [
                            { tag: 'BENCHMARK IMPACT', metric: '+38% Lift', copy: 'Higher conversions when customer reviews sit beside pricing.' },
                            { tag: 'SPREADSHEET PACK', metric: '12 Creatives', copy: 'Generate full carousel ad variations from your review list.' },
                            { tag: 'BRAND KIT SYNC', metric: 'Consistent Fit', copy: 'Every slide matches your brand palette and fonts automatically.' },
                          ];
                          const s = slides[heroSocialSlide];
                          return (
                            <div className="rounded-xl border border-zinc-200 bg-gradient-to-br from-slate-50 to-indigo-50/40 p-4">
                              <div className="flex items-center justify-between text-[10px] font-semibold text-zinc-500">
                                <span>{s.tag} · 1080×1350</span>
                                <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">
                                  Readable Contrast
                                </span>
                              </div>
                              <div
                                className={`mt-2.5 text-2xl font-extrabold text-[#5B5FEF] ${
                                  heroSocialMode === 'editorial'
                                    ? 'font-editorial text-3xl font-normal italic'
                                    : ''
                                }`}
                              >
                                {heroSocialMode === 'metric' ? s.metric : '“Proof sells better.”'}
                              </div>
                              <div className="mt-1 text-xs font-semibold text-zinc-900">{s.copy}</div>
                              <div className="mt-3 flex items-center justify-between border-t border-zinc-200/70 pt-2.5 text-[10px] text-zinc-500">
                                <span>Instant Download Pack</span>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setHeroSocialSlide((i) => (i + 2) % 3)}
                                    className="rounded border border-zinc-200 bg-white p-0.5 text-zinc-600 hover:bg-zinc-50"
                                    aria-label="Previous social slide"
                                  >
                                    <ChevronLeft className="h-3 w-3" />
                                  </button>
                                  <span className="font-semibold text-zinc-800">
                                    0{heroSocialSlide + 1} / 03
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setHeroSocialSlide((i) => (i + 1) % 3)}
                                    className="rounded border border-zinc-200 bg-white p-0.5 text-zinc-600 hover:bg-zinc-50"
                                    aria-label="Next social slide"
                                  >
                                    <ChevronRight className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    )}

                    {heroStudio === 'tours' && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-bold text-zinc-900">{t('hero.tabTourTitle')}</h3>
                          <button
                            type="button"
                            onClick={() => setHeroTourBlur((b) => !b)}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${
                              heroTourBlur
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'border border-zinc-200 bg-zinc-50 text-zinc-600'
                            }`}
                          >
                            {heroTourBlur ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                            {heroTourBlur ? 'Privacy Blur On' : 'Email Visible'}
                          </button>
                        </div>
                        <div className="relative min-h-[210px] overflow-hidden rounded-xl border border-zinc-200 bg-slate-50 sm:h-48">
                          <div
                            className="relative h-full w-full p-3 transition-transform duration-500 ease-out"
                            style={{
                              transform:
                                heroTourPin === 0
                                  ? 'translate3d(2%, 2%, 0) scale(1.04)'
                                  : 'translate3d(-3%, 2%, 0) scale(1.06)',
                            }}
                          >
                            <div className="grid h-full grid-cols-1 gap-2 rounded-lg border border-zinc-200 bg-white p-2.5 shadow-sm sm:grid-cols-3">
                              <div className="rounded bg-zinc-50 p-2">
                                <div className="text-[10px] text-zinc-500">Monthly Sales</div>
                                <div className="text-xs font-bold text-zinc-900">$148.2K</div>
                                <div className="mt-1 text-[9px] font-semibold text-emerald-600">+24% lift</div>
                              </div>
                              <div className="relative rounded bg-zinc-50 p-2">
                                <div className="text-[10px] text-zinc-500">Buyer Email</div>
                                <div
                                  className={`mt-0.5 rounded bg-zinc-200 px-1 py-0.5 text-[9px] font-medium transition ${
                                    heroTourBlur ? 'select-none blur-[3px]' : ''
                                  }`}
                                >
                                  claire.b@buyer.io
                                </div>
                                <EyeOff className="absolute right-1.5 top-1.5 h-3 w-3 text-zinc-500" />
                              </div>
                              <div className="rounded bg-indigo-50/70 p-2">
                                <div className="text-[10px] text-[#5B5FEF]">Guide</div>
                                <div className="text-xs font-bold text-zinc-900">Pan &amp; Zoom</div>
                              </div>
                            </div>
                            {[
                              { x: 24, y: 46, label: 'Sales Results' },
                              { x: 64, y: 40, label: 'Privacy Masking' },
                            ].map((pin, idx) => (
                              <button
                                key={pin.label}
                                type="button"
                                onClick={() => setHeroTourPin(idx)}
                                style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                                className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-[10px] font-bold text-white shadow ${
                                  heroTourPin === idx ? 'pin-pulse bg-[#5B5FEF]' : 'bg-zinc-800'
                                }`}
                              >
                                {idx + 1}
                              </button>
                            ))}
                          </div>
                          <div className="absolute bottom-2.5 left-3 right-3 rounded-lg border border-zinc-200 bg-white/95 px-3 py-1.5 text-[11px] shadow-md backdrop-blur">
                            <span className="font-semibold text-[#5B5FEF]">
                              Step {heroTourPin + 1}:
                            </span>{' '}
                            {heroTourPin === 0
                              ? 'Smooth zoom focused right where buyers look first.'
                              : 'Built-in privacy blur keeps customer details hidden cleanly.'}
                          </div>
                        </div>
                      </div>
                    )}

                    {heroStudio === '3d' && (
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-bold text-zinc-900">{t('hero.tab3dTitle')}</h3>
                            <span className="text-[10px] font-medium text-zinc-500">
                              Drag in 360° or switch PBR finishes live
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setHero3dArOpen(false);
                                setHero3dOrbit((o) => (o === undefined ? -40 : o - 40));
                              }}
                              className="rounded border border-zinc-200 bg-zinc-50 p-1 text-zinc-700 hover:bg-zinc-100"
                              aria-label="Spin 3D left"
                            >
                              <RotateCcw className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setHero3dArOpen(false);
                                setHero3dOrbit(undefined);
                              }}
                              className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[10px] font-semibold text-zinc-700 hover:bg-zinc-100"
                            >
                              Auto Spin
                            </button>
                            <button
                              type="button"
                              onClick={() => setHero3dArOpen((o) => !o)}
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${
                                hero3dArOpen
                                  ? 'bg-[#5B5FEF] text-white'
                                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              }`}
                            >
                              <Smartphone className="h-3 w-3" />
                              {hero3dArOpen ? '3D View' : 'Room AR'}
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 items-center gap-3 rounded-xl border border-zinc-200 bg-gradient-to-b from-slate-100 to-slate-200/70 p-3 sm:grid-cols-12">
                          <div className="flex h-48 items-center justify-center sm:col-span-7">
                            {hero3dArOpen ? (
                              <div className="flex items-center gap-3">
                                <MiniQrPattern size={68} />
                                <div className="text-[11px]">
                                  <div className="font-bold text-zinc-900">Scan to Place in Room</div>
                                  <div className="mt-0.5 text-zinc-600">
                                    Native iOS &amp; Android camera AR handoff.
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <Real3DViewer
                                colorHex={heroSwatch}
                                orbitDeg={hero3dOrbit}
                                autoRotate={hero3dOrbit === undefined}
                                hotspots={[
                                  {
                                    position: '0m 0.96m 0.04m',
                                    normal: '0m 1m 0m',
                                    label: 'Arch',
                                    detail: 'Brushed Alloy Headband',
                                  },
                                  {
                                    position: '-0.68m -0.18m 0.14m',
                                    normal: '-1m 0m 0.4m',
                                    label: 'Drivers',
                                    detail: '40mm Acoustic Shell',
                                  },
                                ]}
                                className="h-48 w-full"
                              />
                            )}
                          </div>

                          <div className="rounded-lg border border-zinc-200/80 bg-white p-3 text-[11px] shadow-sm sm:col-span-5">
                            <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                              Real-Time Finish
                            </div>
                            <div className="mt-0.5 font-bold text-zinc-900">Studio Pro ANC · $299</div>
                            <div className="mt-2.5 flex flex-wrap gap-1.5">
                              {HERO_SWATCHES.map((hex) => (
                                <button
                                  key={hex}
                                  type="button"
                                  onClick={() => setHeroSwatch(hex)}
                                  className={`h-6 w-6 rounded-full border-2 transition ${
                                    heroSwatch === hex
                                      ? 'scale-110 border-[#5B5FEF] ring-2 ring-indigo-500/30'
                                      : 'border-zinc-300'
                                  }`}
                                  style={{ backgroundColor: hex }}
                                  aria-label={`Select color ${hex}`}
                                />
                              ))}
                            </div>
                            <div className="mt-2.5 text-[10px] text-zinc-500">
                              Grab &amp; drag left panel to inspect all angles in real 3D.
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {heroStudio === 'video' && (
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-bold text-zinc-900">{t('hero.tabVideoTitle')}</h3>
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-[#5B5FEF]">
                            9:16 Social Video
                          </span>
                        </div>
                        <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-12">
                          <div className="space-y-1.5 sm:col-span-7">
                            {[
                              { time: '0:00 – 0:06', word: 'HOOK', text: '“Stop paying for five separate tools.”' },
                              { time: '0:06 – 0:18', word: 'PROOF', text: '“Match brand colors automatically.”' },
                              { time: '0:18 – 0:30', word: 'OFFER', text: '“Export vertical reels in one click.”' },
                            ].map((seg, idx) => (
                              <button
                                key={seg.time}
                                type="button"
                                onClick={() => setHeroVideoSeg(idx)}
                                className={`flex w-full items-center justify-between gap-2 rounded-lg border p-2 text-left text-[11px] transition ${
                                  heroVideoSeg === idx
                                    ? 'border-[#5B5FEF] bg-indigo-50/40'
                                    : 'border-zinc-200 bg-zinc-50 hover:bg-white'
                                }`}
                              >
                                <div className="min-w-0">
                                  <span className="text-[9px] text-zinc-500">{seg.time}</span>
                                  <div className="truncate font-medium text-zinc-900">{seg.text}</div>
                                </div>
                                <span className="shrink-0 rounded bg-[#5B5FEF]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#5B5FEF]">
                                  {seg.word}
                                </span>
                              </button>
                            ))}
                          </div>
                          <div className="flex justify-center sm:col-span-5">
                            <div className="relative h-56 w-36 overflow-hidden rounded-2xl border-2 border-zinc-900 bg-zinc-900 shadow-xl sm:h-44 sm:w-28">
                              <img
                                src={AVATARS.justinVideo}
                                alt="Vertical reel preview"
                                className="h-full w-full object-cover opacity-90"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/25" />
                              <div className="absolute inset-x-2 bottom-2.5 rounded-md bg-black/80 px-2 py-1 text-center text-[9px] font-bold text-white backdrop-blur">
                                {heroVideoSeg === 0
                                  ? 'One brand kit'
                                  : heroVideoSeg === 1
                                    ? 'Instant captions'
                                    : 'Ready to post'}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Contextual Client Workflow Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 bg-zinc-50/90 px-4 py-2.5 text-[11px]">
                  <div className="flex flex-wrap items-center gap-2 text-zinc-600">
                    <span className="font-semibold text-zinc-900">{t('thread.step1')}</span>
                    <span className="text-zinc-300">→</span>
                    <span>{t('thread.step2')}</span>
                    <span className="text-zinc-300">→</span>
                    <span>{t('thread.step3')}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(activeStudioMeta.route)}
                    className="inline-flex items-center gap-1 font-semibold text-[#5B5FEF] hover:underline"
                  >
                    {t('thread.openStudio')}
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-5 sm:grid sm:grid-cols-2 lg:col-span-3 lg:flex lg:flex-col">
              <div className="hover-lift-card rounded-xl border border-stone-200/90 bg-white p-4 text-zinc-900 shadow-xl">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-[#5B5FEF]">
                    {t('hero.card3Badge')}
                  </span>
                  <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                    High Contrast
                  </span>
                </div>
                <div className="mt-2.5 text-xl font-extrabold tracking-tight text-[#5B5FEF]">
                  +38% <span className="text-[11px] font-semibold text-zinc-500">Social Pack</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-zinc-700">{t('hero.card3Body')}</p>
                <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-2">
                  <span className="text-[10px] font-semibold text-zinc-500">1080×1350 Post</span>
                  <span className="text-[10px] font-semibold text-[#5B5FEF]">Ready to Share</span>
                </div>
              </div>

              <div className="hover-lift-card rounded-xl border border-stone-200/90 bg-white p-4 text-zinc-900 shadow-xl">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-zinc-900">{t('hero.card4Title')}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-[#5B5FEF]">
                    <QrCode className="h-2.5 w-2.5" />
                    Phone AR
                  </span>
                </div>
                <div className="mt-2 flex h-32 items-center justify-center overflow-hidden rounded-xl border border-indigo-100/70 bg-gradient-to-b from-slate-100 via-white to-indigo-50/70">
                  <Real3DViewer
                    colorHex={heroSwatch}
                    autoRotate
                    className="h-32 w-full"
                  />
                </div>
                <div className="mt-2.5 flex items-center justify-between">
                  <span className="text-[10px] font-medium text-zinc-500">{t('hero.card4Finish')}</span>
                  <div className="flex items-center gap-1.5">
                    {HERO_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setHeroSwatch(hex)}
                        aria-label={`Preview swatch ${hex}`}
                        className={`h-4 w-4 rounded-full border transition ${
                          heroSwatch === hex
                            ? 'scale-110 border-[#5B5FEF] ring-2 ring-indigo-500/30'
                            : 'border-zinc-300'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <p className={`mt-6 text-center text-[11px] ${mutedText}`}>{t('hero.sampleNote')}</p>
        </div>
      </section>

      {/* =====================================================================
          BAND 2: ISOLATED CLIENT-SIDE PIPELINE THREAD
      ====================================================================== */}
      <section className={`border-b py-16 sm:py-20 ${sectionBorder} ${bandSecondary}`}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#6366F1]">
                {t('thread.eyebrow')}
              </div>
              <h2 className={`mt-1 text-xl font-bold tracking-tight sm:text-2xl ${headingColor}`}>
                {t('section.capabilitiesTitle')}
              </h2>
            </div>
            <span className={`text-xs font-medium ${mutedText}`}>
              {t('sub.architectureTitle')}
            </span>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {capNodes.map((cap, idx) => {
              const Icon = cap.icon;
              const selected = activeCap === idx;
              return (
                <button
                  key={cap.titleKey}
                  type="button"
                  onClick={() => setActiveCap(idx)}
                  className={`rounded-xl border p-4 text-left transition-all duration-200 ${
                    selected
                      ? isDark
                        ? 'border-zinc-500/80 border-t-2 border-t-[#5B5FEF] bg-white/[0.04]'
                        : 'border-[#5B5FEF] bg-white shadow-md'
                      : isDark
                        ? 'border-white/[0.08] bg-white/[0.015] hover:border-white/20'
                        : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                        selected
                          ? 'bg-[#5B5FEF] text-white'
                          : isDark
                            ? 'bg-white/10 text-zinc-300'
                            : 'border border-slate-200 bg-white text-[#5B5FEF]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span className="font-mono text-[10px] text-zinc-500">0{idx + 1}</span>
                  </div>
                  <div className={`mt-3 text-xs font-bold ${headingColor}`}>
                    {t(cap.titleKey)}
                  </div>
                  <div className={`mt-1 text-[11px] ${mutedText}`}>{t(cap.subKey)}</div>
                </button>
              );
            })}
          </div>

          {/* Balanced Architectural Detail Bar (Zero wrapping code spaghetti) */}
          <div
            key={activeCap}
            className={`animate-panel-enter mt-4 rounded-xl border p-5 ${
              isDark ? 'border-white/[0.08] bg-[#0B0D14]' : 'border-slate-200 bg-slate-50'
            }`}
          >
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center">
              <div className="flex flex-wrap items-center gap-2 lg:col-span-7">
                {capNodes[activeCap].pipeline.map((step, sIdx) => (
                  <div key={step} className="flex items-center gap-2">
                    <span
                      className={`whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-medium ${
                        isDark
                          ? 'border-white/10 bg-[#121521] text-zinc-200'
                          : 'border-slate-200 bg-white text-slate-800 shadow-sm'
                      }`}
                    >
                      {step}
                    </span>
                    {sIdx < capNodes[activeCap].pipeline.length - 1 && (
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#6366F1]" />
                    )}
                  </div>
                ))}
              </div>
              <p className={`text-xs leading-relaxed lg:col-span-5 lg:text-right ${mutedText}`}>
                {capNodes[activeCap].detail}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          BAND 3: PLATFORM MARQUEE & ECOSYSTEM SUBSECTIONS
      ====================================================================== */}
      <section className={`border-b py-20 sm:py-24 ${sectionBorder} ${bandPrimary}`}>
        <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
          <h2 className={`text-2xl font-bold tracking-tight sm:text-4xl ${headingColor}`}>
            {t('section.integrationsTitle')}
          </h2>
          <p className={`mx-auto mt-3 max-w-2xl text-sm ${mutedText}`}>
            {t('section.integrationsSub')}
          </p>

          {/* Ecosystem Filter Subsections */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
            {(
              [
                { id: 'all', labelKey: 'marquee.all' as TranslationKey, defaultPlatform: 'Shopify' },
                { id: 'ecommerce', labelKey: 'marquee.ecom' as TranslationKey, defaultPlatform: 'Shopify' },
                { id: 'builders', labelKey: 'marquee.builders' as TranslationKey, defaultPlatform: 'Webflow' },
                { id: 'cms', labelKey: 'marquee.cms' as TranslationKey, defaultPlatform: 'WordPress' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setEcosystemFilter(tab.id);
                  setSelectedPlatform(tab.defaultPlatform);
                }}
                className={`rounded-full border px-4 py-1.5 text-xs font-medium transition ${
                  ecosystemFilter === tab.id
                    ? 'border-[#5B5FEF] bg-[#5B5FEF] text-white shadow-sm'
                    : isDark
                      ? 'border-white/10 bg-white/5 text-zinc-300 hover:border-white/25'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                {t(tab.labelKey)}
              </button>
            ))}
          </div>
        </div>

        {/* Seamless Moving Dual-Track Marquee */}
        <div className="marquee-mask mx-auto mt-8 max-w-6xl space-y-2.5 overflow-hidden px-4 py-1 sm:mt-9 sm:space-y-3.5">
          <div className="marquee-row overflow-hidden py-1">
            <div className="marquee-track">
              {[...PLATFORMS, ...PLATFORMS].map((item, idx) => {
                const dimmed = ecosystemFilter !== 'all' && item.group !== ecosystemFilter;
                const active = selectedPlatform === item.name;
                return (
                  <button
                    key={`m1-${item.name}-${idx}`}
                    type="button"
                    onClick={() => {
                      setSelectedPlatform(item.name);
                      setEcosystemFilter(item.group);
                    }}
                    className={`flex h-12 min-w-[148px] shrink-0 items-center justify-center gap-2.5 rounded-xl border bg-white px-4 text-zinc-900 shadow-sm transition hover:-translate-y-0.5 hover:border-[#5B5FEF] sm:h-16 sm:min-w-[202px] sm:gap-3 sm:px-6 ${
                      active ? 'border-[#5B5FEF] ring-2 ring-[#5B5FEF]/25' : 'border-slate-200/90'
                    } ${dimmed ? 'opacity-40' : 'opacity-100'}`}
                  >
                    <PlatformLogoMark id={item.name} />
                    <span className="text-xs font-bold tracking-tight text-zinc-900 sm:text-sm">{item.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="marquee-row overflow-hidden py-1">
            <div className="marquee-track-reverse">
              {[...[...PLATFORMS].reverse(), ...[...PLATFORMS].reverse()].map((item, idx) => {
                const dimmed = ecosystemFilter !== 'all' && item.group !== ecosystemFilter;
                const active = selectedPlatform === item.name;
                return (
                  <button
                    key={`m2-${item.name}-${idx}`}
                    type="button"
                    onClick={() => {
                      setSelectedPlatform(item.name);
                      setEcosystemFilter(item.group);
                    }}
                    className={`flex h-12 min-w-[148px] shrink-0 items-center justify-center gap-2.5 rounded-xl border bg-white px-4 text-zinc-900 shadow-sm transition hover:-translate-y-0.5 hover:border-[#5B5FEF] sm:h-16 sm:min-w-[202px] sm:gap-3 sm:px-6 ${
                      active ? 'border-[#5B5FEF] ring-2 ring-[#5B5FEF]/25' : 'border-slate-200/90'
                    } ${dimmed ? 'opacity-40' : 'opacity-100'}`}
                  >
                    <PlatformLogoMark id={item.name} />
                    <span className="text-xs font-bold tracking-tight text-zinc-900 sm:text-sm">{item.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Full Large Implementable Platform Integration Hub */}
        <div className="mx-auto mt-10 max-w-5xl px-4 sm:px-6">
          <div className={`overflow-hidden rounded-2xl border shadow-xl ${cardContainer}`}>
            <div
              className={`flex flex-col gap-3 border-b px-4 py-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-5 ${
                isDark ? 'border-white/10 bg-black/25' : 'border-stone-200 bg-slate-50/80'
              }`}
            >
              <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center">
                {PLATFORMS.map((p) => (
                  <button
                    key={`hub-${p.name}`}
                    type="button"
                    onClick={() => {
                      setSelectedPlatform(p.name);
                      setEcosystemFilter(p.group);
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition sm:justify-start sm:py-1.5 ${
                      selectedPlatform === p.name
                        ? 'bg-[#5B5FEF] text-white shadow-sm'
                        : isDark
                          ? 'bg-white/[0.04] text-zinc-300 hover:bg-white/10 sm:bg-transparent'
                          : 'bg-white text-slate-700 hover:bg-white/90 sm:bg-transparent'
                    }`}
                  >
                    <PlatformLogoMark id={p.name} />
                    <span>{p.name}</span>
                  </button>
                ))}
              </div>

              <div
                className={`grid w-full grid-cols-3 rounded-lg border p-0.5 text-[11px] sm:inline-flex sm:w-auto ${
                  isDark ? 'border-white/10 bg-[#0B0D14]' : 'border-slate-200 bg-white'
                }`}
              >
                {(
                  [
                    { id: 'testimonials', label: t('integ.tabReviews') },
                    { id: 'tour', label: t('integ.tabTour') },
                    { id: '3d', label: t('integ.tab3d') },
                  ] as const
                ).map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setIntegrationWidget(w.id)}
                    className={`rounded-md px-2.5 py-1 font-medium transition ${
                      integrationWidget === w.id
                        ? 'bg-[#5B5FEF] text-white'
                        : isDark
                          ? 'text-zinc-400 hover:text-white'
                          : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 p-5 sm:p-7 lg:grid-cols-12 lg:items-center">
              <div className="space-y-3 lg:col-span-5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white shadow-sm">
                    <PlatformLogoMark id={selectedPlatform} />
                  </span>
                  <div>
                    <div className={`text-sm font-bold ${headingColor}`}>
                      {activePlatformGuide.heading}
                    </div>
                    <div className={`text-[11px] ${mutedText}`}>{activePlatformGuide.where}</div>
                  </div>
                </div>

                <ol className="space-y-2 pt-1">
                  {activePlatformGuide.steps.map((step, sIdx) => (
                    <li key={step} className="flex items-start gap-2.5 text-xs">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#5B5FEF]/15 text-[10px] font-bold text-[#6366F1]">
                        {sIdx + 1}
                      </span>
                      <span className={isDark ? 'text-zinc-200' : 'text-slate-700'}>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="space-y-3 lg:col-span-7">
                <div
                  className={`rounded-xl border p-4 ${
                    isDark ? 'border-white/10 bg-[#0B0D14]' : 'border-slate-200 bg-slate-950 text-zinc-100'
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-white/10 pb-2.5 text-[11px] text-zinc-400">
                    <span>Paste into {selectedPlatform} ({integrationWidget})</span>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(snippetPreview);
                        setCopiedSnippet(true);
                        setTimeout(() => setCopiedSnippet(false), 1500);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#5B5FEF] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#4F46E5]"
                    >
                      {copiedSnippet ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedSnippet ? t('integ.copiedCode') : t('integ.copyCode')}
                    </button>
                  </div>
                  <code className="mt-3 block overflow-x-auto whitespace-pre-wrap break-all font-mono text-[11px] leading-relaxed text-indigo-200">
                    {snippetPreview}
                  </code>
                </div>

                <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-3 sm:text-[11px]">
                  {[
                    t('integ.badgeAsync'),
                    t('integ.badgeTheme'),
                    t('integ.badgeMobile'),
                  ].map((item) => (
                    <div
                      key={item}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2 font-medium ${
                        isDark
                          ? 'border-white/10 bg-white/[0.03] text-zinc-200'
                          : 'border-slate-200 bg-slate-50 text-slate-700'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          BAND 4: SPLIT INTERACTIVE SHOWCASE WITH INLINE THREADS & SUB-VIEWS
      ====================================================================== */}
      <section className={`border-b py-20 sm:py-24 ${sectionBorder} ${bandSecondary}`}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2
            className={`text-center text-2xl font-bold tracking-tight sm:text-4xl ${headingColor}`}
          >
            {t('section.conversionTitle')}
          </h2>

          <div
            className={`mt-10 grid grid-cols-1 gap-6 rounded-2xl border p-5 sm:p-8 lg:grid-cols-12 lg:items-center ${cardContainer}`}
          >
            {/* Left Thread Rows */}
            <div className="space-y-4 lg:col-span-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#5B5FEF] text-white">
                  <Layers className="h-4 w-4" />
                </span>
                <span className={`text-base font-bold ${headingColor}`}>LuvioIQ</span>
              </div>
              <p className={`text-xs leading-relaxed ${mutedText}`}>{t('section.suiteSub')}</p>

              <div className="space-y-2 pt-1">
                {showcaseRows.map((row) => {
                  const active = activeShowcaseRow === row.id;
                  return (
                    <button
                      key={row.id}
                      type="button"
                      onClick={() => {
                        setActiveShowcaseRow(row.id);
                        setShowcaseSubTab(0);
                      }}
                      className={`w-full rounded-xl border p-3.5 text-left transition-all duration-200 ${
                        active
                          ? isDark
                            ? 'border-white/15 bg-white/[0.06] shadow-sm'
                            : 'border-indigo-300 bg-indigo-50/70 shadow-sm'
                          : isDark
                            ? 'border-transparent hover:bg-white/[0.03]'
                            : 'border-transparent hover:bg-slate-50'
                      }`}
                    >
                      <div className={`text-xs font-semibold ${headingColor}`}>{row.title}</div>
                      <p className={`mt-1 text-[11px] leading-relaxed ${mutedText}`}>
                        {row.subtitle}
                      </p>

                      {active && (
                        <div
                          className={`animate-panel-enter mt-3 space-y-1.5 border-l border-[#5B5FEF]/50 pl-3 text-[11px] ${
                            isDark ? 'text-zinc-300' : 'text-slate-700'
                          }`}
                        >
                          {row.thread.map((step) => (
                            <div key={step} className="flex items-center gap-2">
                              <Check className="h-3 w-3 shrink-0 text-[#6366F1]" />
                              <span>{step}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Interactive Browser Window with Natural Proportions */}
            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white text-zinc-900 shadow-2xl">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-900 px-3.5 py-2.5 text-zinc-300">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-zinc-600" />
                    <span className="h-2.5 w-2.5 rounded-full bg-zinc-600" />
                    <span className="h-2.5 w-2.5 rounded-full bg-zinc-600" />
                  </div>
                  <span className="rounded bg-zinc-800 px-3 py-0.5 text-[11px] text-zinc-300">
                    lumina.shop/{activeShowcaseRow === 'collection' ? 'share-review' : 'reviews'}
                  </span>
                  <div className="flex items-center gap-1 rounded-md bg-zinc-800 p-0.5 text-[10px]">
                    {currentShowcaseMeta.subTabs.map((label, sIdx) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => setShowcaseSubTab(sIdx)}
                        className={`rounded px-2 py-0.5 font-medium transition ${
                          showcaseSubTab === sIdx
                            ? 'bg-[#5B5FEF] text-white'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div
                  key={`${activeShowcaseRow}-${showcaseSubTab}`}
                  className="animate-panel-enter min-h-[310px]"
                >
                  {activeShowcaseRow === 'wall' && showcaseSubTab === 0 && (
                    <div className="p-5">
                      <div className="mb-4 text-center">
                        <div className="text-base font-bold text-zinc-900">
                          {t('showcase.gridTitle')}
                        </div>
                        <div className="text-[11px] text-zinc-500">{t('showcase.gridSub')}</div>
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                        <div className="flex flex-col gap-3 sm:col-span-7">
                          <div className="rounded-xl border border-zinc-200 bg-white p-3.5 shadow-sm">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <img
                                  src={AVATARS.clara}
                                  alt="Sarah Chen"
                                  className="h-7 w-7 rounded-full object-cover"
                                />
                                <div>
                                  <div className="text-[11px] font-bold">Sarah Chen</div>
                                  <div className="text-[9px] text-zinc-500">Growth Marketing · Storefront</div>
                                </div>
                              </div>
                              <StarsRow />
                            </div>
                            <p className="mt-2 text-[11px] leading-relaxed text-zinc-700">
                              “<mark className="rounded bg-yellow-200 px-1 font-semibold text-zinc-950">Matches our storefront fonts and brand colors</mark> automatically on desktop and mobile.”
                            </p>
                          </div>

                          <div className="rounded-xl border border-zinc-200 bg-white p-3.5 shadow-sm">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <img
                                  src={AVATARS.rohan}
                                  alt="Daniel Kim"
                                  className="h-7 w-7 rounded-full object-cover"
                                />
                                <div>
                                  <div className="text-[11px] font-bold">Daniel Kim</div>
                                  <div className="text-[9px] text-zinc-500">Product Lead · Storefront</div>
                                </div>
                              </div>
                              <StarsRow />
                            </div>
                            <p className="mt-2 text-[11px] leading-relaxed text-zinc-600">
                              “Dropped cleanly onto our checkout page with zero design adjustments needed.”
                            </p>
                          </div>
                        </div>

                        <div className="group relative overflow-hidden rounded-xl border border-zinc-200 bg-zinc-900 text-white shadow-sm sm:col-span-5">
                          <img
                            src={AVATARS.lenaVideo}
                            alt="Customer video review"
                            className="h-full min-h-[206px] w-full object-cover opacity-85 transition-transform duration-500 group-hover:scale-105"
                          />
                          <span className="absolute left-2.5 top-2.5 rounded bg-black/65 px-2 py-0.5 text-[9px] font-semibold backdrop-blur">
                            0:54 · Customer Story
                          </span>
                          <button
                            type="button"
                            onClick={() => setBand4VideoPlaying((p) => !p)}
                            aria-label="Play Lena Vogel video story"
                            className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#5B5FEF] shadow-lg transition hover:scale-110"
                          >
                            {band4VideoPlaying ? (
                              <Pause className="h-3.5 w-3.5 fill-current" />
                            ) : (
                              <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                            )}
                          </button>
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/55 to-transparent p-3">
                            {band4VideoPlaying && (
                              <div className="mb-1.5 flex items-center gap-2 rounded bg-black/60 px-2 py-1">
                                <AudioEqualizer playing colorClass="bg-indigo-400" />
                                <span className="text-[9px] font-semibold text-indigo-200">Playing clip</span>
                              </div>
                            )}
                            <div className="text-xs font-semibold">Lena Vogel</div>
                            <div className="mb-1 text-[10px] text-zinc-300">Video Story · 0:54</div>
                            <StarsRow />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeShowcaseRow === 'wall' && showcaseSubTab === 1 && (
                    <div className="relative flex min-h-[310px] flex-col justify-between bg-gradient-to-b from-slate-50 to-slate-100 p-6">
                      <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
                        <span>Storefront Pricing View · Rotating Buyer Alert</span>
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          Every 6 seconds
                        </span>
                      </div>

                      <div className="my-3 flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[#5B5FEF]">
                            Lumina Pro Plan
                          </div>
                          <div className="mt-0.5 text-sm font-bold text-zinc-900">
                            All-in-One Marketing Suite
                          </div>
                          <div className="text-[11px] text-zinc-500">
                            3-day free trial · Cancel anytime
                          </div>
                        </div>
                        <span className="rounded-lg bg-[#5B5FEF] px-3.5 py-2 text-xs font-semibold text-white">
                          Start Trial
                        </span>
                      </div>

                      <div className="max-w-sm rounded-xl border border-indigo-200 bg-white p-3.5 shadow-xl">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={AVATARS.andrew}
                              alt="Jordan Taylor"
                              className="h-9 w-9 rounded-full object-cover"
                            />
                            <div>
                              <div className="text-xs font-bold text-zinc-900">Jordan Taylor · Lumina</div>
                              <StarsRow />
                            </div>
                          </div>
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                            FOMO Toast
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-zinc-700">
                          “Clean floating proof card rotates through approved reviews smoothly.”
                        </p>
                      </div>
                    </div>
                  )}

                  {activeShowcaseRow === 'collection' && (
                    <div className="flex min-h-[310px] items-center justify-center bg-[#FFFDF7] p-6">
                      <div className="w-full max-w-sm rounded-xl border border-zinc-200 bg-white p-5 text-center shadow-md">
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#5B5FEF] text-white shadow-md shadow-indigo-500/20">
                          {showcaseSubTab === 0 ? (
                            <MessageSquareQuote className="h-5 w-5" />
                          ) : (
                            <Film className="h-5 w-5" />
                          )}
                        </span>
                        <h3 className="mt-3 text-sm font-bold text-zinc-900">
                          {showcaseSubTab === 0
                            ? t('showcase.colPreviewTitle')
                            : 'Browser 30s Webcam Recorder'}
                        </h3>
                        <p className="mt-1 text-[11px] text-zinc-500">
                          {showcaseSubTab === 0
                            ? t('showcase.colPreviewSub')
                            : 'Record crisp customer webcam clips straight from phone or desktop.'}
                        </p>
                        <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                          {['Fast Setup', 'Great Brand Fit', 'More Signups'].map((topic) => (
                            <button
                              key={topic}
                              type="button"
                              onClick={() => setCollectionPrompt(topic)}
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium transition ${
                                collectionPrompt === topic
                                  ? 'bg-[#5B5FEF] text-white'
                                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                              }`}
                            >
                              {topic}
                            </button>
                          ))}
                        </div>
                        <div className="mt-3 flex justify-center gap-1">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => setCollectionStars(n)}
                              aria-label={`Rate ${n} stars`}
                              className="p-0.5 transition hover:scale-110"
                            >
                              <Star
                                className={`h-5 w-5 ${
                                  n <= collectionStars
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-zinc-300'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                        <div className="mt-1 text-[10px] font-semibold text-zinc-500">
                          {collectionPrompt} · {collectionStars}.0 / 5 Stars
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate('/collect/acme-cloud')}
                          className="mt-3.5 w-full rounded-lg bg-[#5B5FEF] py-2 text-[11px] font-semibold text-white transition hover:bg-[#4F46E5]"
                        >
                          {t('showcase.colPreviewCta')}
                        </button>
                      </div>
                    </div>
                  )}

                  {activeShowcaseRow === 'inbox' && (
                    <div className="space-y-2.5 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-zinc-900">
                        <span>
                          {showcaseSubTab === 0
                            ? t('showcase.inboxHeader')
                            : 'Customer Spreadsheet Importer'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] text-[#5B5FEF]">
                            {showcaseSubTab === 0
                              ? `${Object.values(band4ApprovedIds).filter(Boolean).length} Approved`
                              : '3 Rows Ready'}
                          </span>
                        </div>
                      </div>
                      {showcaseSubTab === 0 ? (
                        [
                          {
                            id: 'elena',
                            name: 'Elena Vance',
                            quote: '“Clean video collector workflow without login friction.”',
                            avatar: AVATARS.elena,
                          },
                          {
                            id: 'jordan',
                            name: 'Jordan Taylor',
                            quote: '“Matched our storefront palette and typography cleanly.”',
                            avatar: AVATARS.andrew,
                          },
                          {
                            id: 'rohan',
                            name: 'Rohan Mehta',
                            quote: '“Imported directly from our customer review sheet.”',
                            avatar: AVATARS.rohan,
                          },
                        ].map((entry) => {
                          const approved = Boolean(band4ApprovedIds[entry.id]);
                          return (
                            <div
                              key={entry.id}
                              className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-zinc-50/70 px-3 py-2.5 transition hover:border-indigo-200 hover:bg-indigo-50/20"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <img
                                  src={entry.avatar}
                                  alt={entry.name}
                                  className="h-8 w-8 shrink-0 rounded-full object-cover"
                                />
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-zinc-900">
                                    {entry.name}
                                  </div>
                                  <div className="truncate text-[10px] text-zinc-500">
                                    {entry.quote}
                                  </div>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setBand4ApprovedIds((prev) => ({
                                    ...prev,
                                    [entry.id]: !prev[entry.id],
                                  }))
                                }
                                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${
                                  approved
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'border border-zinc-200 bg-white text-zinc-600 hover:border-[#5B5FEF] hover:text-[#5B5FEF]'
                                }`}
                              >
                                <Check className="h-3 w-3" />
                                {approved ? 'Approved' : 'Approve'}
                              </button>
                            </div>
                          );
                        })
                      ) : (
                        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white text-[11px]">
                          <div className="min-w-[420px]">
                          <div className="grid grid-cols-12 border-b border-zinc-100 bg-zinc-50 px-3 py-2 text-[10px] font-bold uppercase text-zinc-500">
                            <span className="col-span-3">Customer</span>
                            <span className="col-span-3">Company</span>
                            <span className="col-span-2">Rating</span>
                            <span className="col-span-4">Quote</span>
                          </div>
                          {[
                            { name: 'Jordan T.', co: 'Nimbus', rate: '5 ★', quote: 'Zero design clashes' },
                            { name: 'Elena V.', co: 'Lumina', rate: '5 ★', quote: 'Fast customer clips' },
                            { name: 'Rohan M.', co: 'GlowSkin', rate: '5 ★', quote: 'Synced to pricing page' },
                          ].map((row) => (
                            <div
                              key={row.name}
                              className="grid grid-cols-12 border-b border-zinc-100 px-3 py-2 text-zinc-700 last:border-b-0"
                            >
                              <span className="col-span-3 font-semibold text-zinc-900">{row.name}</span>
                              <span className="col-span-3 text-zinc-500">{row.co}</span>
                              <span className="col-span-2 font-semibold text-amber-500">{row.rate}</span>
                              <span className="col-span-4 truncate text-zinc-600">{row.quote}</span>
                            </div>
                          ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {activeShowcaseRow === 'tours' && (
                    <div className="space-y-3 p-5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-900">
                          {t('showcase.tourHeader')}
                        </span>
                        <button
                          type="button"
                          onClick={() => setBand4TourBlur((b) => !b)}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${
                            band4TourBlur
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'border border-zinc-200 bg-zinc-50 text-zinc-600'
                          }`}
                        >
                          {band4TourBlur ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                          {band4TourBlur ? 'Privacy Blur On' : 'Email Visible'}
                        </button>
                      </div>
                      <div className="relative h-52 overflow-hidden rounded-xl border border-zinc-200 bg-slate-100 p-4">
                        <div
                          className="h-full rounded-lg border border-zinc-200 bg-white p-3.5 shadow-sm transition-transform duration-500"
                          style={{
                            transform:
                              showcaseSubTab === 1
                                ? 'translate3d(-3%, 2%, 0) scale(1.07)'
                                : 'translate3d(2%, 0, 0) scale(1.03)',
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-zinc-800">Lumina Campaign Insights</span>
                            <span className="rounded bg-indigo-50 px-2 py-0.5 text-[9px] font-bold text-[#5B5FEF]">
                              LuvioIQ Guide
                            </span>
                          </div>
                          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                            <div className="rounded-md bg-indigo-50/70 p-2">
                              <div className="text-[9px] text-zinc-500">Sales Lift</div>
                              <div className="text-xs font-bold text-zinc-900">+28.4%</div>
                            </div>
                            <div
                              className={`relative flex flex-col justify-center rounded-md border p-2 text-[10px] transition ${
                                showcaseSubTab === 1
                                  ? 'border-indigo-400 bg-zinc-100 ring-2 ring-indigo-500/20'
                                  : 'border-zinc-200 bg-zinc-50'
                              }`}
                            >
                              <div className="text-[9px] text-zinc-500">Buyer Contact</div>
                              <span
                                className={`font-medium text-zinc-800 transition ${
                                  band4TourBlur ? 'select-none blur-[3px]' : ''
                                }`}
                              >
                                claire.b@buyer.io
                              </span>
                            </div>
                            <div className="rounded-md bg-emerald-50/70 p-2">
                              <div className="text-[9px] text-emerald-700">Export Status</div>
                              <div className="mt-0.5 text-xs font-bold text-emerald-800">GIF Ready</div>
                            </div>
                          </div>
                        </div>
                        <span
                          className="pin-pulse absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#5B5FEF] text-xs font-bold text-white shadow-md transition-all duration-500"
                          style={{
                            left: showcaseSubTab === 0 ? '26%' : '51%',
                            top: '55%',
                          }}
                        >
                          {showcaseSubTab === 0 ? '1' : '2'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          BAND 5: 2-COLUMN DETAILED MODULE BENTO WITH SUBSECTION SWITCHERS
      ====================================================================== */}
      <section className={`border-b py-20 sm:py-24 ${sectionBorder} ${bandPrimary}`}>
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 sm:px-6 lg:grid-cols-2">
          {/* Card 1: 3D & AR Module */}
          <div className={`hover-lift-card flex flex-col justify-between rounded-2xl border p-6 sm:p-7 ${cardContainer}`}>
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#5B5FEF]/15 text-[#6366F1]">
                    <Box className="h-4 w-4" />
                  </span>
                  <h3 className={`text-lg font-bold ${headingColor}`}>{t('bento.3d.title')}</h3>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${
                    isDark
                      ? 'border-white/10 bg-white/5 text-zinc-300'
                      : 'border-slate-200 bg-slate-100 text-slate-600'
                  }`}
                >
                  {t('bento.3d.badge')}
                </span>
              </div>
              <p className={`mt-2.5 text-xs leading-relaxed ${mutedText}`}>{t('bento.3d.sub')}</p>

              {/* Subsection Switcher Pills */}
              <div
                className={`mt-4 grid w-full grid-cols-3 rounded-lg border p-0.5 text-[11px] sm:inline-flex sm:w-auto ${
                  isDark ? 'border-white/10 bg-[#0B0D14]' : 'border-slate-200 bg-slate-100'
                }`}
              >
                {(
                  [
                    { id: 'elements', labelKey: 'sub.tabElements' as TranslationKey },
                    { id: 'thread', labelKey: 'sub.tabThread' as TranslationKey },
                    { id: 'specs', labelKey: 'sub.tabSpecs' as TranslationKey },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setBento3dTab(sub.id)}
                    className={`rounded-md px-2 py-1.5 text-center font-medium leading-tight transition sm:px-2.5 sm:py-1 ${
                      bento3dTab === sub.id
                        ? 'bg-[#5B5FEF] text-white'
                        : isDark
                          ? 'text-zinc-400 hover:text-white'
                          : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t(sub.labelKey)}
                  </button>
                ))}
              </div>

              <div key={bento3dTab} className="animate-panel-enter mt-4">
                {bento3dTab === 'elements' && (
                  <div
                    className={`rounded-xl border p-4 sm:p-5 ${
                      isDark
                        ? 'border-white/10 bg-[#0B0D14]/90 text-white'
                        : 'border-slate-200 bg-gradient-to-b from-slate-900 to-slate-950 text-white'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                      <div className="flex flex-wrap gap-1.5">
                        {(['Swatches', 'Phone AR', 'Pins', 'QR AR'] as const).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setActiveOrbitNode(mode)}
                            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition ${
                              activeOrbitNode === mode
                                ? 'bg-[#5B5FEF] text-white shadow-sm'
                                : 'bg-white/10 text-zinc-300 hover:bg-white/15'
                            }`}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {HERO_SWATCHES.map((hex) => (
                          <button
                            key={`bento-swatch-${hex}`}
                            type="button"
                            onClick={() => setHeroSwatch(hex)}
                            aria-label={`Finish swatch ${hex}`}
                            className={`h-4 w-4 rounded-full border transition ${
                              heroSwatch === hex
                                ? 'scale-110 border-white ring-2 ring-[#5B5FEF]'
                                : 'border-white/25'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
                      <div className="flex h-52 flex-col items-center justify-center rounded-xl bg-[radial-gradient(circle_at_50%_35%,rgba(91,95,239,0.22),rgba(11,13,20,0.96))] p-2 ring-1 ring-white/10 sm:col-span-6 sm:h-48">
                        {activeOrbitNode === 'QR AR' || activeOrbitNode === 'Phone AR' ? (
                          <div className="flex flex-col items-center text-center">
                            <MiniQrPattern size={68} />
                            <span className="mt-2 text-[10px] font-semibold text-emerald-300">
                              Scan on Mobile Camera
                            </span>
                          </div>
                        ) : (
                          <Real3DViewer
                            colorHex={heroSwatch}
                            orbitDeg={hero3dOrbit}
                            autoRotate={hero3dOrbit === undefined}
                            hotspots={[
                              {
                                position: '0m 0.96m 0.04m',
                                normal: '0m 1m 0m',
                                label: 'Arch',
                                detail: 'Brushed Alloy Headband',
                              },
                              {
                                position: '-0.68m -0.18m 0.14m',
                                normal: '-1m 0m 0.4m',
                                label: 'Cup',
                                detail: '40mm Studio Drivers',
                              },
                            ]}
                            className="h-48 w-full"
                          />
                        )}
                      </div>

                      <div className="rounded-xl border border-white/10 bg-[#171B2A] p-3.5 sm:col-span-6">
                        <div className="flex items-center justify-between text-[11px] font-semibold">
                          <span>Feature: {activeOrbitNode}</span>
                          <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
                            Interactive
                          </span>
                        </div>
                        <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-300">
                          {activeOrbitNode === 'Swatches' &&
                            'Instant finish color updates across 2–5 clickable product variants.'}
                          {activeOrbitNode === 'Phone AR' &&
                            'One-tap iPhone & Android camera view to place items in any room.'}
                          {activeOrbitNode === 'Pins' &&
                            'Clickable 3D surface callouts showcasing product features and materials.'}
                          {activeOrbitNode === 'QR AR' &&
                            'Auto-generated Scan-to-AR QR code for instant desktop-to-phone handoff.'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {bento3dTab === 'thread' && (
                  <div
                    className={`space-y-2.5 rounded-xl border p-4 text-xs ${
                      isDark ? 'border-white/10 bg-[#0B0D14]' : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    {[
                      '01 · Upload your 3D product file quickly',
                      '02 · Pin feature callouts & 2–5 finish colors',
                      '03 · Share a Scan-to-AR QR code & store embed',
                    ].map((line) => (
                      <div
                        key={line}
                        className={`rounded-lg border px-3 py-2.5 ${
                          isDark
                            ? 'border-white/10 bg-[#121521] text-zinc-200'
                            : 'border-slate-200 bg-white text-slate-800'
                        }`}
                      >
                        {line}
                      </div>
                    ))}
                  </div>
                )}

                {bento3dTab === 'specs' && (
                  <div
                    className={`grid grid-cols-2 gap-2.5 rounded-xl border p-4 text-xs ${
                      isDark ? 'border-white/10 bg-[#0B0D14]' : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    {[
                      { k: '3D File Formats', v: '.glb & .gltf' },
                      { k: 'Material Finishes', v: 'Up to 5 Live Swatches' },
                      { k: 'Mobile AR', v: 'iPhone & Android Camera AR' },
                      { k: 'Mobile Handoff', v: 'Scan-to-AR QR Code' },
                    ].map((sp) => (
                      <div
                        key={sp.k}
                        className={`rounded-lg border p-3 ${
                          isDark ? 'border-white/10 bg-[#121521]' : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="text-[10px] text-zinc-400">{sp.k}</div>
                        <div className={`mt-0.5 text-[11px] font-semibold ${headingColor}`}>
                          {sp.v}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('/features/3d')}
              className={`mt-5 inline-flex items-center gap-1.5 text-xs font-semibold ${
                isDark ? 'text-zinc-200 hover:text-white' : 'text-[#5B5FEF] hover:text-[#4F46E5]'
              }`}
            >
              {t('bento.learnMore')}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Card 2: Product Tours Module */}
          <div className={`hover-lift-card flex flex-col justify-between rounded-2xl border p-6 sm:p-7 ${cardContainer}`}>
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#5B5FEF]/15 text-[#6366F1]">
                    <MousePointerClick className="h-4 w-4" />
                  </span>
                  <h3 className={`text-lg font-bold ${headingColor}`}>{t('bento.tour.title')}</h3>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${
                    isDark
                      ? 'border-white/10 bg-white/5 text-zinc-300'
                      : 'border-slate-200 bg-slate-100 text-slate-600'
                  }`}
                >
                  {t('bento.tour.badge')}
                </span>
              </div>
              <p className={`mt-2.5 text-xs leading-relaxed ${mutedText}`}>{t('bento.tour.sub')}</p>

              {/* Subsection Switcher Pills */}
              <div
                className={`mt-4 grid w-full grid-cols-3 rounded-lg border p-0.5 text-[11px] sm:inline-flex sm:w-auto ${
                  isDark ? 'border-white/10 bg-[#0B0D14]' : 'border-slate-200 bg-slate-100'
                }`}
              >
                {(
                  [
                    { id: 'elements', labelKey: 'sub.tabElements' as TranslationKey },
                    { id: 'thread', labelKey: 'sub.tabThread' as TranslationKey },
                    { id: 'specs', labelKey: 'sub.tabSpecs' as TranslationKey },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setBentoTourTab(sub.id)}
                    className={`rounded-md px-2 py-1.5 text-center font-medium leading-tight transition sm:px-2.5 sm:py-1 ${
                      bentoTourTab === sub.id
                        ? 'bg-[#5B5FEF] text-white'
                        : isDark
                          ? 'text-zinc-400 hover:text-white'
                          : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t(sub.labelKey)}
                  </button>
                ))}
              </div>

              <div key={bentoTourTab} className="animate-panel-enter mt-4">
                {bentoTourTab === 'elements' && (
                  <div className="rounded-xl border border-zinc-200 bg-white p-4 text-zinc-900 shadow-2xl">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-2.5 text-[10px] font-medium text-zinc-500">
                      <span className="inline-flex items-center gap-1">
                        <Check className="h-3 w-3 text-[#5B5FEF]" /> Guided Steps
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck className="h-3 w-3 text-[#5B5FEF]" /> Privacy Blur
                      </span>
                      <span className="rounded-full border border-zinc-300 bg-zinc-900 px-2 py-0.5 font-semibold text-white">
                        {bentoSteps[tourBentoStep].label}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div>
                        <div className="text-xs font-bold text-zinc-900">
                          Interactive Product Guide
                        </div>
                        <div className="text-[10px] text-zinc-500">Click through live steps</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTourBentoStep((s) => (s + 1) % bentoSteps.length)}
                        className="rounded-md bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold text-[#5B5FEF] hover:bg-indigo-100"
                      >
                        {t('bento.tourNext')}
                      </button>
                    </div>

                    <div className="relative mt-3 overflow-hidden rounded-lg border border-zinc-200 bg-slate-50 p-3">
                      <div
                        className="grid grid-cols-1 gap-2 rounded-md border border-zinc-200 bg-white p-2.5 transition-transform duration-500 sm:grid-cols-3"
                        style={{
                          transform:
                            tourBentoStep === 0
                              ? 'scale(1.04) translate3d(2%, 0, 0)'
                              : tourBentoStep === 1
                                ? 'scale(1.08) translate3d(-2%, 0, 0)'
                                : 'scale(1)',
                        }}
                      >
                        <div className="rounded bg-indigo-50/70 p-2">
                          <div className="text-[9px] text-zinc-500">Signups</div>
                          <div className="text-xs font-bold text-zinc-900">+42%</div>
                        </div>
                        <div className="rounded bg-zinc-50 p-2">
                          <div className="text-[9px] text-zinc-500">Buyer Email</div>
                          <div
                            className={`text-[10px] font-medium text-zinc-700 ${
                              tourBentoStep === 1 ? 'select-none blur-[3px]' : ''
                            }`}
                          >
                            alex@shop.com
                          </div>
                        </div>
                        <div className="rounded bg-emerald-50/70 p-2">
                          <div className="text-[9px] text-emerald-700">Share</div>
                          <div className="text-[10px] font-bold text-emerald-800">GIF Ready</div>
                        </div>
                      </div>
                      <div className="mt-2.5 text-xs font-semibold text-zinc-900">
                        {bentoSteps[tourBentoStep].prompt}
                      </div>
                    </div>
                  </div>
                )}

                {bentoTourTab === 'thread' && (
                  <div
                    className={`space-y-2.5 rounded-xl border p-4 text-xs ${
                      isDark ? 'border-white/10 bg-[#0B0D14]' : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    {[
                      '01 · Add UI screenshots and click to pin interactive steps',
                      '02 · Drag blur boxes over emails or private account numbers',
                      '03 · Export your guided walkthrough as a shareable looping GIF',
                    ].map((line) => (
                      <div
                        key={line}
                        className={`rounded-lg border px-3 py-2.5 ${
                          isDark
                            ? 'border-white/10 bg-[#121521] text-zinc-200'
                            : 'border-slate-200 bg-white text-slate-800'
                        }`}
                      >
                        {line}
                      </div>
                    ))}
                  </div>
                )}

                {bentoTourTab === 'specs' && (
                  <div
                    className={`grid grid-cols-2 gap-2.5 rounded-xl border p-4 text-xs ${
                      isDark ? 'border-white/10 bg-[#0B0D14]' : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    {[
                      { k: 'Step Motion', v: 'Smooth Pan & Zoom' },
                      { k: 'Callouts', v: 'Viewport-Safe Tooltips' },
                      { k: 'Data Privacy', v: 'Built-in Blur Regions' },
                      { k: 'Exports', v: 'Looping GIF & Embed' },
                    ].map((sp) => (
                      <div
                        key={sp.k}
                        className={`rounded-lg border p-3 ${
                          isDark ? 'border-white/10 bg-[#121521]' : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="text-[10px] text-zinc-400">{sp.k}</div>
                        <div className={`mt-0.5 text-[11px] font-semibold ${headingColor}`}>
                          {sp.v}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('/features/tours')}
              className={`mt-5 inline-flex items-center gap-1.5 text-xs font-semibold ${
                isDark ? 'text-zinc-200 hover:text-white' : 'text-[#5B5FEF] hover:text-[#4F46E5]'
              }`}
            >
              {t('bento.learnMore')}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* =====================================================================
          BAND 6: TOOL CONSOLIDATION ROI TABLE
      ====================================================================== */}
      <section className={`border-b py-20 sm:py-24 ${sectionBorder} ${bandSecondary}`}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#5B5FEF]/40 bg-[#5B5FEF]/10 px-3 py-1 text-[11px] font-semibold text-[#6366F1]">
                <Layers className="h-3 w-3" />
                {t('section.roiBadge')}
              </div>
              <h2 className={`mt-3 text-2xl font-bold tracking-tight sm:text-3xl ${headingColor}`}>
                {t('section.roiTitle')}
              </h2>
              <p className={`mt-3 text-sm leading-relaxed ${mutedText}`}>{t('section.roiSub')}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('/signup')}
                  className="rounded-lg bg-[#5B5FEF] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#4F46E5]"
                >
                  {t('hero.ctaPrimary')}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/pricing')}
                  className={`rounded-lg border px-5 py-2.5 text-xs font-medium ${
                    isDark
                      ? 'border-white/15 bg-[#121521] text-zinc-200 hover:border-white/30'
                      : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'
                  }`}
                >
                  {t('feature.comparePlans')}
                </button>
              </div>
            </div>

            <div className={`overflow-hidden rounded-2xl border lg:col-span-7 ${cardContainer}`}>
              <table className="w-full text-left text-xs">
                <thead
                  className={`border-b ${
                    isDark
                      ? 'border-white/10 bg-black/30 text-zinc-400'
                      : 'border-slate-200 bg-slate-50 text-slate-500'
                  }`}
                >
                  <tr>
                    <th className="px-4 py-3.5 font-medium">{t('roi.col1')}</th>
                    <th className="px-4 py-3.5 font-medium">{t('roi.col2')}</th>
                    <th className={`px-4 py-3.5 font-semibold ${headingColor}`}>{t('roi.col3')}</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDark ? 'divide-white/10' : 'divide-slate-200'}`}>
                  {comparisonRows.map((row) => (
                    <tr key={row.category}>
                      <td className={`px-4 py-3.5 ${isDark ? 'text-zinc-200' : 'text-slate-800'}`}>
                        {row.category}
                      </td>
                      <td className="px-4 py-3.5 text-zinc-400 line-through">{row.standalone}</td>
                      <td className="px-4 py-3.5 font-semibold text-emerald-500">
                        <span className="inline-flex items-center gap-1.5">
                          <Check className="h-3.5 w-3.5" />
                          {row.showcraft}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          BAND 7: SAMPLE SPOTLIGHT QUOTE FORMAT & FINAL CTA
      ====================================================================== */}
      <section className={`${bandPrimary} pb-20 pt-24`}>
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="relative rounded-2xl border border-amber-200/70 bg-[#FFFDF5] px-6 pb-10 pt-14 text-center text-zinc-900 shadow-2xl sm:px-12">
            <img
              src={AVATARS.andrew}
              alt="Illustrative quote preview avatar"
              className="absolute -top-9 left-1/2 h-[72px] w-[72px] -translate-x-1/2 rounded-full object-cover ring-4 ring-[#FFFDF5] shadow-lg"
            />
            <div className="mb-2 inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-amber-900">
              {t('spotlight.badge')}
            </div>
            <div className="text-xs font-semibold text-zinc-700">{t('spotlight.attribution')}</div>
            <blockquote className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-zinc-800 sm:text-lg">
              {t('spotlight.quote')}{' '}
              <mark className="rounded bg-yellow-200 px-1.5 py-0.5 font-semibold text-zinc-950">
                {t('spotlight.highlight')}
              </mark>
            </blockquote>
            <div className="mt-5 flex justify-center gap-1 text-amber-400">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
              ))}
            </div>
          </div>

          <div className="mt-16 text-center">
            <h2 className={`text-2xl font-bold tracking-tight sm:text-4xl ${headingColor}`}>
              {t('section.ctaBottomTitle')}
            </h2>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/signup')}
                className={`group inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold shadow-lg transition-all duration-300 hover:-translate-y-0.5 ${
                  isDark
                    ? 'bg-[#5B5FEF] text-white shadow-indigo-500/25 hover:bg-[#4F46E5]'
                    : 'bg-zinc-950 text-white shadow-zinc-900/15 hover:bg-zinc-800'
                }`}
              >
                <span>{t('hero.ctaPrimary')}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
