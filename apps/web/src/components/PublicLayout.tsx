import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowRight,
  Box,
  Building2,
  ChevronDown,
  Code2,
  CreditCard,
  Film,
  Layers,
  Menu,
  MessageSquareQuote,
  Moon,
  MousePointerClick,
  Palette,
  Rocket,
  ShoppingBag,
  Smartphone,
  Sun,
  Users,
  X,
} from 'lucide-react';
import {
  SITE_LANGUAGES,
  useSitePreferences,
  type TranslationKey,
} from '../providers/SitePreferencesProvider';
import { CountryFlag } from './CountryFlag';
import { LuvioWordmark } from './ShowCraftLogo';

interface PublicLayoutProps {
  children: ReactNode;
  currentPath: string;
  onNavigate: (path: string) => void;
}

interface DropdownItem {
  titleKey: TranslationKey;
  descKey: TranslationKey;
  path: string;
  icon: typeof Box;
  badge?: string;
}

const FEATURE_STUDIOS_MENU: DropdownItem[] = [
  {
    titleKey: 'dropdown.fomo',
    descKey: 'dropdown.fomoDesc',
    path: '/features/testimonials',
    icon: MessageSquareQuote,
  },
  {
    titleKey: 'dropdown.social',
    descKey: 'dropdown.socialDesc',
    path: '/features/social',
    icon: Layers,
  },
  {
    titleKey: 'dropdown.tours',
    descKey: 'dropdown.toursDesc',
    path: '/features/tours',
    icon: MousePointerClick,
  },
  {
    titleKey: 'dropdown.3d',
    descKey: 'dropdown.3dDesc',
    path: '/features/3d',
    icon: Box,
  },
  {
    titleKey: 'dropdown.video',
    descKey: 'dropdown.videoDesc',
    path: '/features/video',
    icon: Film,
  },
];

const FEATURE_VISUAL_CARDS: Array<{
  titleKey: TranslationKey;
  descKey: TranslationKey;
  path: string;
  image: string;
  icon: typeof Box;
}> = [
  {
    titleKey: 'studio.testimonials',
    descKey: 'dropdown.fomoDesc',
    path: '/features/testimonials',
    image: '/media/video-lena.webp',
    icon: MessageSquareQuote,
  },
  {
    titleKey: 'studio.tours',
    descKey: 'dropdown.toursDesc',
    path: '/features/tours',
    image: '/media/preview-tours.webp',
    icon: MousePointerClick,
  },
  {
    titleKey: 'studio.3d',
    descKey: 'dropdown.3dDesc',
    path: '/features/3d',
    image: '/media/preview-3d.webp',
    icon: Box,
  },
  {
    titleKey: 'studio.social',
    descKey: 'dropdown.socialDesc',
    path: '/features/social',
    image: '/media/preview-social.webp',
    icon: Layers,
  },
];

const FEATURE_PLATFORM_MENU: DropdownItem[] = [
  {
    titleKey: 'dropdown.brandKit',
    descKey: 'dropdown.brandKitDesc',
    path: '/features/brand-kit',
    icon: Palette,
    badge: 'Core',
  },
  {
    titleKey: 'dropdown.embeds',
    descKey: 'dropdown.embedsDesc',
    path: '/features/embeds',
    icon: Code2,
  },
  {
    titleKey: 'dropdown.video',
    descKey: 'dropdown.videoDesc',
    path: '/features/video',
    icon: Film,
  },
  {
    titleKey: 'dropdown.collector',
    descKey: 'dropdown.collectorDesc',
    path: '/collect/acme-cloud',
    icon: Users,
    badge: 'Sample',
  },
];

const SOLUTIONS_TEAMS_MENU: DropdownItem[] = [
  {
    titleKey: 'dropdown.saas',
    descKey: 'dropdown.saasDesc',
    path: '/solutions/saas',
    icon: Rocket,
  },
  {
    titleKey: 'dropdown.ecommerce',
    descKey: 'dropdown.ecommerceDesc',
    path: '/solutions/ecommerce',
    icon: ShoppingBag,
  },
  {
    titleKey: 'dropdown.agencies',
    descKey: 'dropdown.agenciesDesc',
    path: '/solutions/agencies',
    icon: Building2,
  },
  {
    titleKey: 'dropdown.cmarketing',
    descKey: 'dropdown.cmarketingDesc',
    path: '/solutions/customer-marketing',
    icon: Users,
  },
];

const ROUTE_SEO: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'LuvioIQ — Customer Testimonials, Interactive Product Tours & 3D Showcases',
    description:
      'Collect verified customer testimonials, build interactive product walkthroughs, showcase 3D & AR products, and generate social creatives from one Brand Kit.',
  },
  '/features/testimonials': {
    title: 'Customer Testimonials & Wall of Love | LuvioIQ',
    description:
      'Collect video and written customer reviews via one branded link, import spreadsheets in bulk, and publish responsive Wall of Love or FOMO widgets on any website.',
  },
  '/features/social': {
    title: 'Social Studio for Carousels & Bulk Ad Creatives | LuvioIQ',
    description:
      'Create multi-slide social carousels and convert spreadsheet rows into on-brand PNG and PDF creative packs synced to your Brand Kit.',
  },
  '/features/tours': {
    title: 'Interactive Product Tours & Walkthroughs | LuvioIQ',
    description:
      'Guide visitors through your product with pan-and-zoom hotspots, built-in privacy blur boxes, and one-click looping GIF exports.',
  },
  '/features/3d': {
    title: 'Interactive 3D & Mobile AR Product Viewer | LuvioIQ',
    description:
      'Showcase rotatable 3D product models with clickable color finishes, feature callouts, and instant Scan-to-AR QR codes.',
  },
  '/features/video': {
    title: 'Short-Form Video Studio & Timed Captions | LuvioIQ',
    description:
      'Produce vertical 9:16 launch videos with synced highlighted captions, voiceover previews, and instant MP4 downloads.',
  },
  '/features/brand-kit': {
    title: 'Brand Kit Manager & Automatic Design Sync | LuvioIQ',
    description:
      'Import brand colors, fonts, and logos straight from your website and apply consistent styling across every LuvioIQ studio.',
  },
  '/features/embeds': {
    title: 'Theme-Safe Website Embeds for Stores & Landing Pages | LuvioIQ',
    description:
      'Add one lightweight snippet to Shopify, Webflow, WordPress, or custom websites with automatic responsive sizing and zero theme conflicts.',
  },
  '/solutions/saas': {
    title: 'LuvioIQ for B2B SaaS Growth & Product Marketing',
    description:
      'Turn landing page traffic into qualified demos with guided interactive product tours, customer review grids, and FOMO popups.',
  },
  '/solutions/ecommerce': {
    title: 'LuvioIQ for Retail, E-Commerce & Hardware Brands',
    description:
      'Boost buyer confidence with interactive 3D product views, live color finishes, mobile AR try-on QR codes, and customer video reviews.',
  },
  '/solutions/agencies': {
    title: 'LuvioIQ for Creative & Marketing Agencies',
    description:
      'Manage separate client Brand Kits, export bulk campaign ad packs from spreadsheets, and deliver white-label widgets without third-party branding.',
  },
  '/solutions/customer-marketing': {
    title: 'LuvioIQ for Customer Marketing & Advocacy Teams',
    description:
      'Collect customer stories once from a simple collector link and turn approved reviews into site widgets, social posts, and vertical reels.',
  },
  '/pricing': {
    title: 'Pricing — Simple Plans for Teams & Agencies | LuvioIQ',
    description:
      'Start free with your Brand Kit and upgrade seamlessly as your customer proof, product tour, and 3D showcase needs grow.',
  },
};

export function PublicLayout({ children, currentPath, onNavigate }: PublicLayoutProps) {
  const { theme, toggleTheme, lang, setLang, t } = useSitePreferences();
  const isDark = theme === 'dark';

  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState<'features' | 'solutions' | null>(null);
  const [openMenu, setOpenMenu] = useState<'features' | 'solutions' | 'lang' | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const hoverCloseTimer = useRef<number | null>(null);
  const hoverOpenedAtRef = useRef<{ menu: 'features' | 'solutions'; at: number } | null>(null);

  const openDropdownOnHover = (menu: 'features' | 'solutions') => {
    if (hoverCloseTimer.current !== null) {
      window.clearTimeout(hoverCloseTimer.current);
      hoverCloseTimer.current = null;
    }
    if (openMenu !== menu) {
      hoverOpenedAtRef.current = { menu, at: Date.now() };
      setOpenMenu(menu);
    }
  };

  const toggleDropdownOnClick = (menu: 'features' | 'solutions') => {
    cancelHoverClose();
    if (
      hoverOpenedAtRef.current?.menu === menu &&
      Date.now() - hoverOpenedAtRef.current.at < 400
    ) {
      hoverOpenedAtRef.current = null;
      setOpenMenu(menu);
      return;
    }
    hoverOpenedAtRef.current = null;
    setOpenMenu((m) => (m === menu ? null : menu));
  };

  const scheduleHoverClose = () => {
    if (hoverCloseTimer.current !== null) {
      window.clearTimeout(hoverCloseTimer.current);
    }
    hoverCloseTimer.current = window.setTimeout(() => {
      setOpenMenu((prev) => (prev === 'features' || prev === 'solutions' ? null : prev));
    }, 150);
  };

  const cancelHoverClose = () => {
    if (hoverCloseTimer.current !== null) {
      window.clearTimeout(hoverCloseTimer.current);
      hoverCloseTimer.current = null;
    }
  };

  useEffect(() => {
    const seo = ROUTE_SEO[currentPath] ?? ROUTE_SEO['/'];
    document.title = seo.title;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) {
      descMeta.setAttribute('content', seo.description);
    }
    const canonical = document.querySelector('link[rel="canonical"]');
    const url = `https://luvioiq.com${currentPath === '/' ? '/' : currentPath}`;
    if (canonical) {
      canonical.setAttribute('href', url);
    }
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', seo.title);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', seo.description);
    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute('content', url);
  }, [currentPath]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const go = (path: string) => {
    setOpenMenu(null);
    setMobileOpen(false);
    setMobileSection(null);
    onNavigate(path);
  };

  const activeLangMeta = SITE_LANGUAGES.find((l) => l.code === lang) ?? SITE_LANGUAGES[0];

  const renderDropdownItem = (item: DropdownItem) => {
    const Icon = item.icon;
    const isActive = currentPath === item.path;
    return (
      <a
        key={item.path}
        href={item.path}
        onClick={(e) => {
          e.preventDefault();
          go(item.path);
        }}
        className={`group flex items-start gap-3 rounded-xl p-2.5 transition ${
          isActive
            ? isDark
              ? 'bg-[#5B5FEF]/15 text-white'
              : 'bg-indigo-50 text-slate-950'
            : isDark
              ? 'text-zinc-200 hover:bg-white/[0.06]'
              : 'text-slate-800 hover:bg-slate-100'
        }`}
      >
        <span
          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition ${
            isActive
              ? 'border-[#5B5FEF] bg-[#5B5FEF] text-white'
              : isDark
                ? 'border-white/10 bg-white/5 text-[#818CF8] group-hover:border-[#5B5FEF]/50'
                : 'border-slate-200 bg-white text-[#5B5FEF] group-hover:border-indigo-300'
          }`}
        >
          <Icon className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 text-xs font-semibold">
            {t(item.titleKey)}
            {item.badge && (
              <span className="rounded-full bg-[#5B5FEF]/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#6366F1]">
                {item.badge}
              </span>
            )}
          </span>
          <span
            className={`mt-0.5 block text-[11px] leading-snug ${
              isDark ? 'text-zinc-400' : 'text-slate-500'
            }`}
          >
            {t(item.descKey)}
          </span>
        </span>
      </a>
    );
  };

  return (
    <div
      className={`flex min-h-screen flex-col transition-colors duration-300 ${
        isDark ? 'bg-[#0B0D14] text-zinc-100' : 'bg-[#FAF9F6] text-slate-900'
      }`}
    >
      {/* Clean Editorial Announcement Strip (Strictly inline across all viewports) */}
      <div
        id="suite-banner"
        className={`border-b px-3 py-1.5 text-[11px] font-medium ${
          isDark
            ? 'border-white/[0.06] bg-[#131726] text-zinc-300'
            : 'border-stone-200/80 bg-[#18181B] text-zinc-200'
        }`}
      >
        <a
          href="/features/brand-kit"
          onClick={(e) => {
            e.preventDefault();
            go('/features/brand-kit');
          }}
          className="group mx-auto flex max-w-6xl items-center justify-center gap-2 whitespace-nowrap transition hover:text-white"
        >
          <span className="shrink-0 rounded-full bg-[#5B5FEF] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
            Suite
          </span>
          <span className="min-w-0 truncate">
            5 conversion studios powered by one Brand Kit — Testimonials, Tours, 3D AR, Social &amp; Reels
          </span>
          <ArrowRight className="h-3 w-3 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
        </a>
      </div>

      {/* Edge-to-Edge Frosted Sticky Navbar (Zero layout collision on scroll) */}
      <header
        ref={headerRef}
        onMouseLeave={scheduleHoverClose}
        className={`sticky top-0 z-50 border-b backdrop-blur-xl transition-colors duration-200 ${
          isDark
            ? 'border-white/[0.08] bg-[#0B0D14]/90'
            : 'border-stone-200/90 bg-white/95'
        }`}
      >
        <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Logo */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              go('/');
            }}
            aria-label="LuvioIQ"
            className="group flex items-center"
          >
            <LuvioWordmark
              isDark={isDark}
              className="h-7 w-auto transition-transform duration-200 group-hover:scale-[1.02]"
            />
          </a>

          {/* Primary Nav (Hover Intent + Click Accessible) */}
          <nav className="hidden items-center gap-2 lg:flex">
            <button
              type="button"
              onMouseEnter={() => openDropdownOnHover('features')}
              onClick={() => toggleDropdownOnClick('features')}
              aria-expanded={openMenu === 'features'}
              className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all duration-200 ${
                currentPath.startsWith('/features') || openMenu === 'features'
                  ? isDark
                    ? 'bg-white/10 text-white'
                    : 'bg-stone-100 text-zinc-950'
                  : isDark
                    ? 'text-zinc-300 hover:bg-white/[0.05] hover:text-white'
                    : 'text-zinc-600 hover:bg-stone-100/70 hover:text-zinc-950'
              }`}
            >
              <span>{t('nav.features')}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  openMenu === 'features' ? 'rotate-180' : ''
                }`}
              />
            </button>

            <button
              type="button"
              onMouseEnter={() => openDropdownOnHover('solutions')}
              onClick={() => toggleDropdownOnClick('solutions')}
              aria-expanded={openMenu === 'solutions'}
              className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all duration-200 ${
                currentPath.startsWith('/solutions') || openMenu === 'solutions'
                  ? isDark
                    ? 'bg-white/10 text-white'
                    : 'bg-stone-100 text-zinc-950'
                  : isDark
                    ? 'text-zinc-300 hover:bg-white/[0.05] hover:text-white'
                    : 'text-zinc-600 hover:bg-stone-100/70 hover:text-zinc-950'
              }`}
            >
              <span>{t('nav.solutions')}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  openMenu === 'solutions' ? 'rotate-180' : ''
                }`}
              />
            </button>

            <a
              href="/pricing"
              onMouseEnter={() => {
                cancelHoverClose();
                setOpenMenu(null);
              }}
              onClick={(e) => {
                e.preventDefault();
                go('/pricing');
              }}
              className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all duration-200 ${
                currentPath === '/pricing'
                  ? isDark
                    ? 'bg-white/10 text-white'
                    : 'bg-stone-100 text-zinc-950'
                  : isDark
                    ? 'text-zinc-300 hover:bg-white/[0.05] hover:text-white'
                    : 'text-zinc-600 hover:bg-stone-100/70 hover:text-zinc-950'
              }`}
            >
              {t('nav.pricing')}
            </a>
          </nav>

          {/* Right Utility & CTA Cluster (Desktop CTAs + Always-Visible Far-Right Language Translator + Mobile Controls) */}
          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 lg:flex">
              <button
                type="button"
                onClick={toggleTheme}
                title={isDark ? t('nav.themeToLight') : t('nav.themeToDark')}
                aria-label={isDark ? t('nav.themeToLight') : t('nav.themeToDark')}
                className={`flex h-8 w-8 items-center justify-center rounded-full border transition-all duration-200 ${
                  isDark
                    ? 'border-white/10 bg-white/5 text-amber-300 hover:border-white/25'
                    : 'border-stone-200 bg-white text-zinc-700 hover:border-stone-300'
                }`}
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              <a
                href="/login"
                onClick={(e) => {
                  e.preventDefault();
                  go('/login');
                }}
                className={`rounded-full px-3 py-1.5 text-[13px] font-medium transition ${
                  isDark ? 'text-zinc-300 hover:text-white' : 'text-zinc-700 hover:text-zinc-950'
                }`}
              >
                {t('nav.signin')}
              </a>
              <a
                href="/features/tours"
                onClick={(e) => {
                  e.preventDefault();
                  go('/features/tours');
                }}
                className={`rounded-full px-4 py-1.5 text-[13px] font-semibold transition-all duration-200 ${
                  isDark
                    ? 'border border-white/15 bg-white/10 text-white hover:bg-white/15'
                    : 'bg-zinc-950 text-white hover:bg-zinc-800'
                }`}
              >
                {t('hero.ctaDemo')}
              </a>
              <a
                href="/signup"
                onClick={(e) => {
                  e.preventDefault();
                  go('/signup');
                }}
                className={`group inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-semibold transition-all duration-200 ${
                  isDark
                    ? 'bg-[#5B5FEF] text-white shadow-md shadow-indigo-500/20 hover:bg-[#4F46E5]'
                    : 'border border-stone-300 bg-white text-zinc-950 shadow-sm hover:border-zinc-950 hover:bg-stone-50'
                }`}
              >
                <span>{t('nav.startFree')}</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </a>
            </div>

            {/* Mobile Theme & Drawer Toggle */}
            <div className="flex items-center gap-1.5 lg:hidden">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? t('nav.themeToLight') : t('nav.themeToDark')}
                className={`flex h-8 w-8 items-center justify-center rounded-full border ${
                  isDark
                    ? 'border-white/10 bg-white/5 text-amber-300'
                    : 'border-stone-200 bg-white text-zinc-700'
                }`}
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                className={`flex h-8 w-8 items-center justify-center rounded-full border ${
                  isDark
                    ? 'border-white/10 bg-white/5 text-zinc-200'
                    : 'border-stone-200 bg-white text-zinc-800'
                }`}
                aria-label="Toggle menu"
              >
                {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>

            {/* Far-Right Single-Column Page Language Translator (Visible on Desktop & Mobile Navbar) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'lang' ? null : 'lang'))}
                aria-label="Select page language"
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-semibold transition-all duration-200 ${
                  isDark
                    ? 'border-white/10 bg-white/5 text-zinc-200 hover:border-white/25'
                    : 'border-stone-200 bg-white text-zinc-700 hover:border-stone-300'
                }`}
              >
                <CountryFlag code={activeLangMeta.code} size={16} />
                <span className="text-[11px] font-semibold tracking-wide">
                  {activeLangMeta.short}
                </span>
                <ChevronDown className="h-3 w-3 opacity-70" />
              </button>

              {openMenu === 'lang' && (
                <div
                  className={`animate-mega-menu absolute right-0 mt-2 w-60 rounded-2xl border p-2 shadow-2xl ${
                    isDark
                      ? 'border-white/10 bg-[#121521] text-zinc-100'
                      : 'border-stone-200 bg-white text-zinc-900'
                  }`}
                >
                  <div
                    className={`mb-1.5 px-2.5 pt-1 text-[10px] font-bold uppercase tracking-wider ${
                      isDark ? 'text-zinc-400' : 'text-zinc-500'
                    }`}
                  >
                    {t('nav.globalLanguages')}
                  </div>
                  <div className="flex max-h-[340px] flex-col gap-0.5 overflow-y-auto pr-0.5">
                    {SITE_LANGUAGES.map((item) => (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => {
                          setLang(item.code);
                          setOpenMenu(null);
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition ${
                          lang === item.code
                            ? 'bg-[#5B5FEF] font-semibold text-white'
                            : isDark
                              ? 'text-zinc-200 hover:bg-white/10'
                              : 'text-zinc-700 hover:bg-stone-100'
                        }`}
                      >
                        <CountryFlag code={item.code} size={16} />
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        <span
                          className={`text-[10px] font-semibold ${
                            lang === item.code
                              ? 'text-white/80'
                              : isDark
                                ? 'text-zinc-500'
                                : 'text-zinc-400'
                          }`}
                        >
                          {item.short}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Full-Width Hover/Click Features Visual Mega-Menu (Strictly absolute - zero layout shift) */}
        {openMenu === 'features' && (
          <div
            onMouseEnter={cancelHoverClose}
            onMouseLeave={scheduleHoverClose}
            className={`animate-mega-menu absolute inset-x-0 top-full z-50 border-b shadow-2xl backdrop-blur-xl ${
              isDark
                ? 'border-white/10 bg-[#101420]/98 text-zinc-100 shadow-black/60'
                : 'border-stone-200 bg-white/98 text-zinc-900 shadow-zinc-900/10'
            }`}
          >
            <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Left: 4 Editorial Photography Visual Studio Cards */}
                <div className="lg:col-span-8">
                  <div
                    className={`mb-3 text-[10px] font-semibold uppercase tracking-wider ${
                      isDark ? 'text-zinc-400' : 'text-zinc-500'
                    }`}
                  >
                    {t('dropdown.studiosTitle')}
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {FEATURE_VISUAL_CARDS.map((card) => {
                      const CardIcon = card.icon;
                      return (
                        <a
                          key={card.path}
                          href={card.path}
                          onClick={(e) => {
                            e.preventDefault();
                            go(card.path);
                          }}
                          className="group relative overflow-hidden rounded-xl border border-white/10 bg-zinc-900 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
                        >
                          <div className="aspect-[4/3] overflow-hidden">
                            <img
                              src={card.image}
                              alt={t(card.titleKey)}
                              className="h-full w-full object-cover opacity-85 transition-transform duration-500 ease-out group-hover:scale-105 group-hover:opacity-100"
                            />
                          </div>
                          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/10" />
                          <div className="absolute left-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-lg bg-white/90 text-zinc-900 shadow-sm backdrop-blur">
                            <CardIcon className="h-3.5 w-3.5" />
                          </div>
                          <div className="absolute inset-x-0 bottom-0 p-3 text-white">
                            <div className="flex items-center justify-between gap-1 text-xs font-semibold">
                              <span className="truncate">{t(card.titleKey)}</span>
                              <ArrowRight className="h-3 w-3 shrink-0 opacity-70 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:opacity-100" />
                            </div>
                            <p className="mt-0.5 line-clamp-1 text-[10px] text-zinc-300">
                              {t(card.descKey)}
                            </p>
                          </div>
                        </a>
                      );
                    })}
                  </div>
                </div>

                {/* Right: Brand Kit & Publishing Workflows */}
                <div
                  className={`border-t pt-4 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0 ${
                    isDark ? 'border-white/10' : 'border-stone-200'
                  }`}
                >
                  <div
                    className={`mb-2.5 px-2 text-[10px] font-semibold uppercase tracking-wider ${
                      isDark ? 'text-zinc-400' : 'text-zinc-500'
                    }`}
                  >
                    {t('dropdown.platformTitle')}
                  </div>
                  <div className="space-y-1">
                    {FEATURE_PLATFORM_MENU.map(renderDropdownItem)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Full-Width Hover/Click Solutions Visual Mega-Menu (Strictly absolute - zero layout shift) */}
        {openMenu === 'solutions' && (
          <div
            onMouseEnter={cancelHoverClose}
            onMouseLeave={scheduleHoverClose}
            className={`animate-mega-menu absolute inset-x-0 top-full z-50 border-b shadow-2xl backdrop-blur-xl ${
              isDark
                ? 'border-white/10 bg-[#101420]/98 text-zinc-100 shadow-black/60'
                : 'border-stone-200 bg-white/98 text-zinc-900 shadow-zinc-900/10'
            }`}
          >
            <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Featured Editorial Card with Visual Image */}
                <div className="lg:col-span-4">
                  <a
                    href="/features/tours"
                    onClick={(e) => {
                      e.preventDefault();
                      go('/features/tours');
                    }}
                    className={`group flex h-full flex-col justify-between overflow-hidden rounded-2xl border p-4 transition-all duration-300 hover:-translate-y-0.5 ${
                      isDark
                        ? 'border-indigo-500/30 bg-gradient-to-br from-[#5B5FEF]/20 to-[#141827] hover:border-indigo-400/50'
                        : 'border-indigo-200 bg-gradient-to-br from-indigo-50 to-[#FAF9F6] hover:border-indigo-300 hover:shadow-md'
                    }`}
                  >
                    <div>
                      <div className="relative mb-3.5 overflow-hidden rounded-xl border border-white/10 bg-zinc-900">
                        <img
                          src="/media/preview-tours.webp"
                          alt="Interactive product tour and customer conversion workflow"
                          className="h-32 w-full object-cover opacity-90 transition-transform duration-500 ease-out group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                        <span className="absolute left-3 top-3 rounded-full bg-[#5B5FEF] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow">
                          Conversion Guide
                        </span>
                      </div>
                      <h4
                        className={`text-sm font-bold leading-snug ${
                          isDark ? 'text-white' : 'text-zinc-950'
                        }`}
                      >
                        Pair verified reviews with interactive walkthroughs &amp; 3D product views.
                      </h4>
                    </div>
                    <span className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B5FEF]">
                      <span>{t('hero.ctaDemo')}</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                    </span>
                  </a>
                </div>

                {/* Middle: By Team */}
                <div className="lg:col-span-4">
                  <div
                    className={`mb-2.5 px-2 text-[10px] font-semibold uppercase tracking-wider ${
                      isDark ? 'text-zinc-400' : 'text-zinc-500'
                    }`}
                  >
                    {t('dropdown.teamsTitle')}
                  </div>
                  <div className="space-y-1">
                    {SOLUTIONS_TEAMS_MENU.map(renderDropdownItem)}
                  </div>
                </div>

                {/* Right: Live Interactive Previews */}
                <div
                  className={`border-t pt-4 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0 ${
                    isDark ? 'border-white/10' : 'border-stone-200'
                  }`}
                >
                  <div
                    className={`mb-2.5 px-2 text-[10px] font-semibold uppercase tracking-wider ${
                      isDark ? 'text-zinc-400' : 'text-zinc-500'
                    }`}
                  >
                    {t('dropdown.liveTitle')}
                  </div>
                  <div className="space-y-1">
                    <a
                      href="/view/3d/studio-headphones"
                      onClick={(e) => {
                        e.preventDefault();
                        go('/view/3d/studio-headphones');
                      }}
                      className={`group flex items-start gap-3 rounded-xl p-2.5 transition ${
                        isDark ? 'hover:bg-white/[0.06]' : 'hover:bg-stone-100'
                      }`}
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#5B5FEF]/15 text-[#6366F1]">
                        <Smartphone className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 text-xs font-semibold">
                          <span>{t('dropdown.public3d')}</span>
                          <ArrowRight className="h-3 w-3 opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100" />
                        </span>
                        <span
                          className={`mt-0.5 block text-[11px] ${
                            isDark ? 'text-zinc-400' : 'text-slate-500'
                          }`}
                        >
                          {t('dropdown.public3dDesc')}
                        </span>
                      </span>
                    </a>

                    <a
                      href="/pricing"
                      onClick={(e) => {
                        e.preventDefault();
                        go('/pricing');
                      }}
                      className={`group flex items-start gap-3 rounded-xl p-2.5 transition ${
                        isDark ? 'hover:bg-white/[0.06]' : 'hover:bg-stone-100'
                      }`}
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#5B5FEF]/15 text-[#6366F1]">
                        <CreditCard className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 text-xs font-semibold">
                          <span>{t('nav.pricing')}</span>
                          <ArrowRight className="h-3 w-3 opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100" />
                        </span>
                        <span
                          className={`mt-0.5 block text-[11px] ${
                            isDark ? 'text-zinc-400' : 'text-slate-500'
                          }`}
                        >
                          {t('dropdown.pricingDesc')}
                        </span>
                      </span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Mobile Drawer with Accordion Sections & Subsections */}
        {mobileOpen && (
          <div
            className={`animate-mega-menu absolute inset-x-0 top-full z-50 max-h-[82vh] overflow-y-auto border-b px-4 py-4 shadow-2xl lg:hidden ${
              isDark
                ? 'border-white/10 bg-[#0B0D14] text-zinc-100'
                : 'border-stone-200 bg-white text-zinc-900'
            }`}
          >
            <div className="space-y-2">
              {/* Mobile Accordion Section: Features */}
              <div
                className={`rounded-xl border ${
                  isDark ? 'border-white/10 bg-[#121623]' : 'border-stone-200 bg-stone-50/70'
                }`}
              >
                <button
                  type="button"
                  onClick={() =>
                    setMobileSection((s) => (s === 'features' ? null : 'features'))
                  }
                  aria-expanded={mobileSection === 'features'}
                  className="flex w-full items-center justify-between px-3.5 py-3 text-left text-xs font-semibold"
                >
                  <span>{t('nav.features')}</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform duration-200 ${
                      mobileSection === 'features' ? 'rotate-180 text-[#5B5FEF]' : 'opacity-70'
                    }`}
                  />
                </button>

                {mobileSection === 'features' && (
                  <div
                    className={`space-y-3 border-t px-3 pb-3 pt-2.5 ${
                      isDark ? 'border-white/10' : 'border-stone-200'
                    }`}
                  >
                    <div>
                      <div
                        className={`mb-1.5 px-1 text-[10px] font-bold uppercase tracking-wider ${
                          isDark ? 'text-indigo-400' : 'text-[#5B5FEF]'
                        }`}
                      >
                        {t('dropdown.studiosTitle')}
                      </div>
                      <div className="space-y-1">
                        {FEATURE_STUDIOS_MENU.map((item) => {
                          const Icon = item.icon;
                          return (
                            <button
                              key={`mob-feat-${item.path}`}
                              type="button"
                              onClick={() => go(item.path)}
                              className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-xs font-medium transition ${
                                isDark ? 'hover:bg-white/10' : 'hover:bg-white'
                              }`}
                            >
                              <Icon className="h-3.5 w-3.5 shrink-0 text-[#5B5FEF]" />
                              <span>{t(item.titleKey)}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div
                      className={`border-t pt-2.5 ${
                        isDark ? 'border-white/10' : 'border-stone-200'
                      }`}
                    >
                      <div
                        className={`mb-1.5 px-1 text-[10px] font-bold uppercase tracking-wider ${
                          isDark ? 'text-zinc-400' : 'text-zinc-500'
                        }`}
                      >
                        {t('dropdown.platformTitle')}
                      </div>
                      <div className="space-y-1">
                        {FEATURE_PLATFORM_MENU.filter((i) => i.path !== '/features/video').map(
                          (item) => {
                            const Icon = item.icon;
                            return (
                              <button
                                key={`mob-plat-${item.path}`}
                                type="button"
                                onClick={() => go(item.path)}
                                className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-xs font-medium transition ${
                                  isDark ? 'hover:bg-white/10' : 'hover:bg-white'
                                }`}
                              >
                                <Icon className="h-3.5 w-3.5 shrink-0 text-[#5B5FEF]" />
                                <span>{t(item.titleKey)}</span>
                              </button>
                            );
                          },
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Mobile Accordion Section: Solutions */}
              <div
                className={`rounded-xl border ${
                  isDark ? 'border-white/10 bg-[#121623]' : 'border-stone-200 bg-stone-50/70'
                }`}
              >
                <button
                  type="button"
                  onClick={() =>
                    setMobileSection((s) => (s === 'solutions' ? null : 'solutions'))
                  }
                  aria-expanded={mobileSection === 'solutions'}
                  className="flex w-full items-center justify-between px-3.5 py-3 text-left text-xs font-semibold"
                >
                  <span>{t('nav.solutions')}</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform duration-200 ${
                      mobileSection === 'solutions' ? 'rotate-180 text-[#5B5FEF]' : 'opacity-70'
                    }`}
                  />
                </button>

                {mobileSection === 'solutions' && (
                  <div
                    className={`space-y-3 border-t px-3 pb-3 pt-2.5 ${
                      isDark ? 'border-white/10' : 'border-stone-200'
                    }`}
                  >
                    <div>
                      <div
                        className={`mb-1.5 px-1 text-[10px] font-bold uppercase tracking-wider ${
                          isDark ? 'text-indigo-400' : 'text-[#5B5FEF]'
                        }`}
                      >
                        {t('dropdown.teamsTitle')}
                      </div>
                      <div className="space-y-1">
                        {SOLUTIONS_TEAMS_MENU.map((item) => {
                          const Icon = item.icon;
                          return (
                            <button
                              key={`mob-sol-${item.path}`}
                              type="button"
                              onClick={() => go(item.path)}
                              className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-xs font-medium transition ${
                                isDark ? 'hover:bg-white/10' : 'hover:bg-white'
                              }`}
                            >
                              <Icon className="h-3.5 w-3.5 shrink-0 text-[#5B5FEF]" />
                              <span>{t(item.titleKey)}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div
                      className={`border-t pt-2.5 ${
                        isDark ? 'border-white/10' : 'border-stone-200'
                      }`}
                    >
                      <div
                        className={`mb-1.5 px-1 text-[10px] font-bold uppercase tracking-wider ${
                          isDark ? 'text-zinc-400' : 'text-zinc-500'
                        }`}
                      >
                        {t('dropdown.liveTitle')}
                      </div>
                      <div className="space-y-1">
                        <button
                          type="button"
                          onClick={() => go('/view/3d/studio-headphones')}
                          className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-xs font-medium transition ${
                            isDark ? 'hover:bg-white/10' : 'hover:bg-white'
                          }`}
                        >
                          <Smartphone className="h-3.5 w-3.5 shrink-0 text-[#5B5FEF]" />
                          <span>{t('dropdown.public3d')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => go('/collect/acme-cloud')}
                          className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-xs font-medium transition ${
                            isDark ? 'hover:bg-white/10' : 'hover:bg-white'
                          }`}
                        >
                          <Users className="h-3.5 w-3.5 shrink-0 text-[#5B5FEF]" />
                          <span>{t('dropdown.collector')}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Mobile Direct Pricing Link */}
              <button
                type="button"
                onClick={() => go('/pricing')}
                className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-left text-xs font-semibold ${
                  isDark
                    ? 'border-white/10 bg-[#121623] hover:bg-white/10'
                    : 'border-stone-200 bg-stone-50/70 hover:bg-stone-100'
                }`}
              >
                <span>{t('nav.pricing')}</span>
                <ArrowRight className="h-3.5 w-3.5 opacity-60" />
              </button>

              <div className={`flex gap-2 border-t pt-3 ${isDark ? 'border-white/10' : 'border-stone-200'}`}>
                <button
                  type="button"
                  onClick={() => go('/login')}
                  className={`flex-1 rounded-full border py-2.5 text-xs font-semibold ${
                    isDark
                      ? 'border-white/15 bg-white/5 text-zinc-200'
                      : 'border-stone-300 bg-white text-zinc-800'
                  }`}
                >
                  {t('nav.signin')}
                </button>
                <button
                  type="button"
                  onClick={() => go('/signup')}
                  className="flex-1 rounded-full bg-[#5B5FEF] py-2.5 text-xs font-semibold text-white"
                >
                  {t('nav.startFree')}
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Enterprise Footer */}
      <footer
        className={`border-t transition-colors ${
          isDark ? 'border-white/10 bg-[#0B0D14]' : 'border-slate-200 bg-white'
        }`}
      >
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-4 py-12 sm:grid-cols-4 sm:px-6">
          <div className="col-span-2 sm:col-span-1">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                go('/');
              }}
              aria-label="LuvioIQ"
              className="inline-flex items-center"
            >
              <LuvioWordmark isDark={isDark} className="h-6 w-auto" />
            </a>
            <p className={`mt-3 text-xs leading-relaxed ${isDark ? 'text-zinc-400' : 'text-slate-500'}`}>
              {t('footer.tagline')}
            </p>
          </div>

          <div>
            <div className={`text-xs font-semibold ${isDark ? 'text-zinc-200' : 'text-slate-900'}`}>
              {t('footer.studios')}
            </div>
            <ul className={`mt-3 space-y-2 text-xs ${isDark ? 'text-zinc-400' : 'text-slate-600'}`}>
              {FEATURE_STUDIOS_MENU.map((item) => (
                <li key={item.path}>
                  <a
                    href={item.path}
                    onClick={(e) => {
                      e.preventDefault();
                      go(item.path);
                    }}
                    className={`transition ${isDark ? 'hover:text-white' : 'hover:text-slate-950'}`}
                  >
                    {t(item.titleKey)}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className={`text-xs font-semibold ${isDark ? 'text-zinc-200' : 'text-slate-900'}`}>
              {t('nav.solutions')}
            </div>
            <ul className={`mt-3 space-y-2 text-xs ${isDark ? 'text-zinc-400' : 'text-slate-600'}`}>
              {SOLUTIONS_TEAMS_MENU.map((item) => (
                <li key={item.path}>
                  <a
                    href={item.path}
                    onClick={(e) => {
                      e.preventDefault();
                      go(item.path);
                    }}
                    className={`transition ${isDark ? 'hover:text-white' : 'hover:text-slate-950'}`}
                  >
                    {t(item.titleKey)}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className={`text-xs font-semibold ${isDark ? 'text-zinc-200' : 'text-slate-900'}`}>
              {t('footer.platform')}
            </div>
            <ul className={`mt-3 space-y-2 text-xs ${isDark ? 'text-zinc-400' : 'text-slate-600'}`}>
              <li>
                <a
                  href="/features/brand-kit"
                  onClick={(e) => {
                    e.preventDefault();
                    go('/features/brand-kit');
                  }}
                  className={`transition ${isDark ? 'hover:text-white' : 'hover:text-slate-950'}`}
                >
                  {t('dropdown.brandKit')}
                </a>
              </li>
              <li>
                <a
                  href="/features/embeds"
                  onClick={(e) => {
                    e.preventDefault();
                    go('/features/embeds');
                  }}
                  className={`transition ${isDark ? 'hover:text-white' : 'hover:text-slate-950'}`}
                >
                  {t('dropdown.embeds')}
                </a>
              </li>
              <li>
                <a
                  href="/pricing"
                  onClick={(e) => {
                    e.preventDefault();
                    go('/pricing');
                  }}
                  className={`transition ${isDark ? 'hover:text-white' : 'hover:text-slate-950'}`}
                >
                  {t('nav.pricing')}
                </a>
              </li>
              <li>
                <a
                  href="/login"
                  onClick={(e) => {
                    e.preventDefault();
                    go('/login');
                  }}
                  className={`transition ${isDark ? 'hover:text-white' : 'hover:text-slate-950'}`}
                >
                  {t('nav.signin')}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className={`border-t ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-[11px] text-zinc-500 sm:px-6">
            <span>
              © {new Date().getFullYear()} LuvioIQ. {t('footer.copyright')}
            </span>
            <span>{t('footer.meta')}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
