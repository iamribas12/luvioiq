export type SiteLang =
  | 'en'
  | 'es'
  | 'zh'
  | 'hi'
  | 'ar'
  | 'pt'
  | 'fr'
  | 'de'
  | 'ja'
  | 'ko'
  | 'it'
  | 'nl'
  | 'tr'
  | 'pl'
  | 'id';

export const SITE_LANGUAGES: Array<{
  code: SiteLang;
  short: string;
  label: string;
}> = [
  { code: 'en', short: 'EN', label: 'English' },
  { code: 'es', short: 'ES', label: 'Español' },
  { code: 'zh', short: 'ZH', label: '中文 (简体)' },
  { code: 'hi', short: 'HI', label: 'हिन्दी' },
  { code: 'ar', short: 'AR', label: 'العربية' },
  { code: 'pt', short: 'PT', label: 'Português' },
  { code: 'fr', short: 'FR', label: 'Français' },
  { code: 'de', short: 'DE', label: 'Deutsch' },
  { code: 'ja', short: 'JA', label: '日本語' },
  { code: 'ko', short: 'KO', label: '한국어' },
  { code: 'it', short: 'IT', label: 'Italiano' },
  { code: 'nl', short: 'NL', label: 'Nederlands' },
  { code: 'tr', short: 'TR', label: 'Türkçe' },
  { code: 'pl', short: 'PL', label: 'Polski' },
  { code: 'id', short: 'ID', label: 'Bahasa Indonesia' },
];

export const EN_DICT = {
  // Navigation & Global
  'nav.features': 'Features',
  'nav.solutions': 'Solutions',
  'nav.pricing': 'Pricing',
  'nav.signin': 'Sign In',
  'nav.startFree': 'Start Free',
  'nav.themeToLight': 'Switch to Light Mode',
  'nav.themeToDark': 'Switch to Dark Mode',
  'nav.globalLanguages': 'Global Languages (15)',
  'dropdown.studiosTitle': 'Creative Studios',
  'dropdown.platformTitle': 'Brand & Publishing',
  'dropdown.teamsTitle': 'Built for Every Team',
  'dropdown.liveTitle': 'Interactive Previews',
  'dropdown.fomo': 'Testimonials & Social Proof',
  'dropdown.fomoDesc': 'Video review links, spreadsheet import, moderation & FOMO popups.',
  'dropdown.social': 'Social Creative Studio',
  'dropdown.socialDesc': 'LinkedIn carousels & instant bulk ad image packs from spreadsheets.',
  'dropdown.tours': 'Interactive Walkthroughs',
  'dropdown.toursDesc': 'Guided product tours with privacy blur & instant GIF exports.',
  'dropdown.3d': '3D & AR Product Viewer',
  'dropdown.3dDesc': 'Interactive 3D product views, live color finishes & Scan-to-AR QR.',
  'dropdown.video': 'Short-Form Video Studio',
  'dropdown.videoDesc': 'Vertical 9:16 launch reels with synced captions and quick video export.',
  'dropdown.brandKit': 'Brand Kit Manager',
  'dropdown.brandKitDesc': 'Sync your brand colors, fonts, and logo across every format automatically.',
  'dropdown.embeds': 'Website Embeds',
  'dropdown.embedsDesc': 'One-click website widgets styled to blend naturally into your store.',
  'dropdown.collector': 'Hosted Collection Form',
  'dropdown.collectorDesc': 'Live webcam recording & structured customer review form preview.',
  'dropdown.saas': 'B2B Software Teams',
  'dropdown.saasDesc': 'Share guided product walkthroughs and verified customer proof.',
  'dropdown.ecommerce': 'Retail & Hardware Brands',
  'dropdown.ecommerceDesc': 'Showcase interactive 3D finishes, mobile AR & buyer reviews on product pages.',
  'dropdown.agencies': 'Creative & Marketing Agencies',
  'dropdown.agenciesDesc': 'Manage separate client Brand Kits and create ad packs in minutes.',
  'dropdown.cmarketing': 'Product & Lifecycle Teams',
  'dropdown.cmarketingDesc': 'Collect customer stories once and publish across every launch channel.',
  'dropdown.public3d': 'Public 3D & AR Viewer',
  'dropdown.public3dDesc': 'Interactive 3D spin and instant phone camera AR preview.',
  'dropdown.pricingDesc': 'Starter, Pro & Ultimate plans with a 3-day free trial.',

  // Studio Tab Names
  'studio.testimonials': 'Social Proof',
  'studio.social': 'Social Studio',
  'studio.tours': 'Walkthroughs',
  'studio.3d': '3D & AR',
  'studio.video': 'Video Reels',

  // Hero & Hero Interactive Cards
  'hero.line1': 'Build interactive proof &',
  'hero.line2': 'product visuals from one kit',
  'hero.subtitle':
    'An all-in-one visual marketing suite for customer reviews, interactive product tours, 3D product showcases, social carousels, and short-form video.',
  'hero.ctaPrimary': 'Start 3-Day Free Trial',
  'hero.ctaDemo': 'Explore Product Tour',
  'hero.subPricing': '3-day free trial · View Pricing →',
  'hero.sampleNote': 'Interactive live preview — click any tab, finish swatch, or walkthrough step to test LuvioIQ.',
  'hero.card1Quote':
    'Approved customer quotes sync straight to our pricing page with zero manual formatting.',
  'hero.card2Sub': 'Customer Video Story',
  'hero.card3Badge': 'Social Ad Pack',
  'hero.card3Body':
    'Turn customer quotes and spreadsheets into dozens of ready-to-post branded carousels.',
  'hero.card4Title': '3D Finish Preview',
  'hero.card4Finish': 'Color Finish',
  'hero.tabModeration': 'Review Showcase & Moderation',
  'hero.tabSocialTitle': 'Social Creative Studio',
  'hero.tabSocialSub': 'Create branded carousels and campaign-ready ad packs in seconds',
  'hero.tabTourTitle': 'Interactive Walkthrough',
  'hero.tab3dTitle': 'Interactive 3D & AR',
  'hero.tabVideoTitle': '9:16 Video Reels',

  // Capabilities Strip
  'section.capabilitiesTitle': 'Built for fast publishing with zero design clashes',
  'cap.1.title': 'Matches Your Site Design',
  'cap.1.sub': 'Blends naturally with your website theme',
  'cap.2.title': 'Fast Visitor Playback',
  'cap.2.sub': 'Instant image, 3D & customer video loading',
  'cap.3.title': 'Campaign-Ready Downloads',
  'cap.3.sub': 'Social PNGs, looping GIFs & 9:16 video reels',
  'cap.4.title': 'Unified Brand Kit',
  'cap.4.sub': 'Colors, fonts & contrast synced everywhere',

  // Integrations Marquee
  'section.integrationsTitle': 'Works with any website or store',
  'section.integrationsSub':
    'Drop a quick embed onto your storefront, landing page, or product page with automatic mobile responsiveness.',

  // Split Showcase
  'section.conversionTitle': 'Unified authoring across every buyer touchpoint',
  'section.suiteBadge': 'ALL-IN-ONE SUITE',
  'section.suiteSub':
    'Keep your colors, readable contrast, and typography consistent while publishing across five high-converting formats.',
  'showcase.col.title': 'Branded Review Link',
  'showcase.col.sub': 'Gather written reviews and 30-second customer webcam stories from one branded link.',
  'showcase.inbox.title': 'Moderation & Spreadsheet Import',
  'showcase.inbox.sub': 'Approve submissions, import customer spreadsheets, and assign live displays.',
  'showcase.wall.title': 'Review Grids & Buyer Popups',
  'showcase.wall.sub': 'Publish responsive Wall of Love grids or subtle FOMO social proof alerts.',
  'showcase.tour.title': 'Guided Product Walkthroughs',
  'showcase.tour.sub': 'Spotlight key product steps, blur private details, and share looping GIF previews.',
  'showcase.gridTitle': 'Customer Showcase Grid',
  'showcase.gridSub': 'Video & written customer reviews styled cleanly to match your brand',
  'showcase.colPreviewTitle': 'Branded Customer Review Form',
  'showcase.colPreviewSub': 'Record a 30-second video clip or share structured written feedback.',
  'showcase.colPreviewCta': 'Open Live Collector Form',
  'showcase.inboxHeader': 'Customer Review Queue',
  'showcase.tourHeader': 'Guided Product Walkthrough',

  // Bento Cards
  'bento.3d.title': 'Interactive 3D & Mobile AR',
  'bento.3d.sub':
    'Offer 2–5 live product color finishes, pin key feature callouts, and share Scan-to-AR QR codes.',
  'bento.3d.badge': '3D Spin + Phone AR',
  'bento.tour.title': 'Guided Walkthroughs & Privacy Blur',
  'bento.tour.sub':
    'Create pan-and-zoom walkthrough steps, blur private details, and export shareable looping GIFs.',
  'bento.tour.badge': 'Blur + GIF Export',
  'bento.learnMore': 'Explore full details',
  'bento.tourNext': 'Next Step →',

  // ROI Comparison Table
  'section.roiBadge': 'Tool Consolidation',
  'section.roiTitle': 'Replace five single-purpose subscriptions with one Brand Kit.',
  'section.roiSub':
    'Eliminate fragmented styling, separate tool subscriptions, and messy manual formatting across campaigns.',
  'roi.col1': 'Visual Capability',
  'roi.col2': 'Separate Subscriptions',
  'roi.col3': 'LuvioIQ Pro',
  'roi.row1': 'Customer Reviews, Spreadsheet Import & FOMO Toast',
  'roi.row2': 'Social Carousels & Bulk Ad Image Packs',
  'roi.row3': 'Interactive Product Tours & Privacy Blur',
  'roi.row4': '3D Product Finishes & Scan-to-AR QR Codes',
  'roi.row5': 'Captioned 9:16 Vertical Video Reels & Export',
  'roi.included': 'Included',

  // Spotlight & CTA
  'spotlight.badge': 'SAMPLE EMBEDDED QUOTE FORMAT',
  'spotlight.attribution': 'Jordan Taylor · Product Operations Lead (Illustrative Template Preview)',
  'spotlight.quote':
    'Consolidating review collection, interactive product guides, and branded launch assets into one workspace makes cross-team publishing effortless.',
  'spotlight.highlight':
    'This highlighted quote card previews how verified customer feedback renders inside your live pricing or checkout pages.',
  'section.ctaBottomTitle': 'Ready to elevate your visual conversion stack?',

  // Shared & Pricing
  'feature.comparePlans': 'Compare Plans',
  'solutions.recommendedStack': 'Included Marketing Workflows',
  'pricing.title': 'Transparent',
  'pricing.titleAccent': 'pricing',
  'pricing.subtitle':
    'Start any plan with a full 3-day free trial. Upgrade to Ultimate anytime for unlimited tools.',
  'pricing.monthly': 'Monthly',
  'pricing.annual': 'Annual',
  'pricing.popular': 'Best Value',
  'pricing.perMonth': '/ month',
  'pricing.faqTitle': 'Frequently asked questions',
  'pricing.freeDesc': 'Launch social proof and guided tours with a 3-day trial.',
  'pricing.freeCta': 'Start 3-Day Trial',
  'pricing.proDesc': 'For growth, product marketing, and commerce teams.',
  'pricing.proCta': 'Start 3-Day Trial',
  'pricing.agencyDesc': 'Every studio and quota unlocked & unlimited.',
  'pricing.agencyCta': 'Start 3-Day Trial',

  // Footer
  'footer.tagline':
    'All-in-one visual marketing suite uniting customer reviews, interactive product tours, 3D product views, social graphics, and vertical video.',
  'footer.studios': 'Studios',
  'footer.platform': 'Platform',
  'footer.copyright': 'All rights reserved.',
  'footer.meta': 'Works on any storefront · Fast, reliable publishing',

  // Section Threads & Subsection Controls
  'thread.eyebrow': 'HOW IT WORKS',
  'thread.openStudio': 'Explore Module',
  'thread.step1': '01 Create',
  'thread.step2': '02 Customize',
  'thread.step3': '03 Publish',
  'marquee.all': 'All Platforms',
  'marquee.ecom': 'E-Commerce',
  'marquee.builders': 'Site Builders',
  'marquee.cms': 'Custom Websites',
  'sub.architectureTitle': 'Seamless performance across every storefront',
  'sub.tabThread': 'Workflow Steps',
  'sub.tabElements': 'Included Capabilities',
  'sub.tabSpecs': 'Highlights',
  'integ.tabReviews': 'Reviews Wall',
  'integ.tabTour': 'Product Tour',
  'integ.tab3d': '3D & AR',
  'integ.copyCode': 'Copy Code',
  'integ.copiedCode': 'Copied Code',
  'integ.badgeAsync': 'Fast Async Loading',
  'integ.badgeTheme': 'Matches Store Theme',
  'integ.badgeMobile': 'Responsive Mobile Fit',
} as const;

export type TranslationKey = keyof typeof EN_DICT;
export type Dictionary = Record<TranslationKey, string>;
