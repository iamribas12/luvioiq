interface EmbedBrandKit {
  primaryColor: string;
  secondaryColor: string;
  bgColor?: string;
  textColor?: string;
  headingFont?: string;
  bodyFont?: string;
}

interface EmbedTestimonial {
  id: string;
  authorName: string;
  authorRole: string;
  authorCompany: string;
  rating: number;
  content: string;
  videoUrl?: string;
  avatarUrl?: string;
}

interface EmbedBlurRegion {
  id: string;
  x_percent: number;
  y_percent: number;
  width_percent: number;
  height_percent: number;
}

interface EmbedTourStep {
  id: string;
  imageUrl?: string;
  x_percent: number;
  y_percent: number;
  zoom_scale: number;
  title: string;
  description: string;
  cta_text: string;
  cta_url?: string;
  blur_regions?: EmbedBlurRegion[];
}

interface EmbedTour {
  id: string;
  title: string;
  slug: string;
  frame_style: 'browser' | 'mobile' | 'frameless' | 'checklist';
  steps: EmbedTourStep[];
}

interface Embed3DHotspot {
  position: string;
  normal: string;
  label: string;
  detail: string;
}

interface Embed3DSwatch {
  name: string;
  hex: string;
}

interface Embed3DShowcase {
  id: string;
  title: string;
  slug: string;
  modelUrl?: string;
  posterUrl?: string;
  variant: 'studio_light' | 'dark_pedestal' | 'split_ecommerce';
  hotspots: Embed3DHotspot[];
  color_swatches?: Embed3DSwatch[];
  buy_now_url?: string;
  price_label?: string;
}

interface EmbedSocialSlide {
  id: string;
  template: string;
  badge: string;
  headline: string;
  body: string;
  metricValue: string;
  metricLabel: string;
  ctaText: string;
}

interface EmbedSocialDeck {
  id: string;
  title: string;
  aspectRatio: string;
  slides: EmbedSocialSlide[];
}

interface EmbedVideoSegment {
  text: string;
  start_sec: number;
  end_sec: number;
  highlight_word: string;
}

interface EmbedVideoProject {
  id: string;
  title: string;
  caption_style: string;
  aspect_ratio: string;
  bgMediaUrl?: string;
  exportedUrl?: string;
  script_segments: EmbedVideoSegment[];
}

interface EmbedResponse {
  workspace?: { name: string; slug: string; planTier?: string };
  brandKit: EmbedBrandKit;
  testimonials?: EmbedTestimonial[];
  tour?: EmbedTour;
  showcase3d?: Embed3DShowcase;
  socialDeck?: EmbedSocialDeck;
  video?: EmbedVideoProject;
  plan_tier?: 'free' | 'pro' | 'agency';
  showPoweredBy?: boolean;
}

interface ModelViewerElement extends HTMLElement {
  model?: {
    materials?: Array<{
      pbrMetallicRoughness?: {
        setBaseColorFactor: (rgba: [number, number, number, number]) => void;
      };
    }>;
  };
}

function hexToRgbaFactor(hex: string): [number, number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255, 1];
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function ensureModelViewerLoaded() {
  if (typeof customElements !== 'undefined' && customElements.get('model-viewer')) {
    return;
  }
  if (document.querySelector('script[data-luvioiq-mv="true"]')) {
    return;
  }
  const mv = document.createElement('script');
  mv.type = 'module';
  mv.src = 'https://unpkg.com/@google/model-viewer@4.4.0/dist/model-viewer.min.js';
  mv.setAttribute('data-luvioiq-mv', 'true');
  document.head.appendChild(mv);
}

const SYSTEM_FONTS = new Set([
  'inter',
  'system-ui',
  'sans-serif',
  'serif',
  'monospace',
  'arial',
  'helvetica',
]);

function ensureGoogleFontLoaded(fontName?: string) {
  if (!fontName || typeof document === 'undefined') return;
  const clean = fontName.trim();
  if (!clean || SYSTEM_FONTS.has(clean.toLowerCase())) return;
  const slug = clean.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  if (document.querySelector(`link[data-luvioiq-font="${slug}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(clean).replace(/%20/g, '+')}:wght@400;500;600;700&display=swap`;
  link.setAttribute('data-luvioiq-font', slug);
  document.head.appendChild(link);
}

export class LuvioIQEmbedElement extends HTMLElement {
  private shadow: ShadowRoot;
  private activeTourStep = 0;
  private activeCarouselIdx = 0;
  private activeSocialSlide = 0;
  private trackedView = false;
  private fomoIdx = 0;
  private fomoDismissed = false;
  private fomoTimer: number | null = null;
  private activeSwatchHex = '';
  private payload: EmbedResponse | null = null;

  static get observedAttributes() {
    return [
      'data-type',
      'data-id',
      'data-slug',
      'workspace-slug',
      'project-slug',
      'studio-type',
      'layout',
      'data-layout',
      'api-base',
      'data-api-base',
      'data-script-src',
    ];
  }

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });
  }

  connectedCallback() {
    void this.loadAndRender();
  }

  disconnectedCallback() {
    if (this.fomoTimer !== null) {
      window.clearInterval(this.fomoTimer);
      this.fomoTimer = null;
    }
  }

  attributeChangedCallback() {
    if (this.isConnected) {
      void this.loadAndRender();
    }
  }

  private resolveType(): 'testimonials' | 'tour' | '3d' | 'social' | 'video' {
    const raw =
      this.getAttribute('data-type') ||
      this.getAttribute('studio-type') ||
      'testimonials';
    if (raw === 'tour' || raw === 'product_tour') return 'tour';
    if (raw === '3d' || raw === '3d_ar') return '3d';
    if (raw === 'social' || raw === 'carousel') return 'social';
    if (raw === 'video' || raw === 'faceless_reel') return 'video';
    return 'testimonials';
  }

  private resolveId(): string {
    return (
      this.getAttribute('data-id') ||
      this.getAttribute('data-slug') ||
      this.getAttribute('workspace-slug') ||
      this.getAttribute('project-slug') ||
      'luvioiq-hq'
    );
  }

  private resolveApiBase(): string {
    const explicit = (
      this.getAttribute('data-api-base') ||
      this.getAttribute('api-base') ||
      ''
    ).replace(/\/$/, '');
    if (explicit) return explicit;

    const scriptSrc = this.getAttribute('data-script-src') || '';
    if (scriptSrc && typeof window !== 'undefined') {
      try {
        const parsed = new URL(scriptSrc, window.location.href);
        if (parsed.origin === window.location.origin) {
          return '';
        }
        if (parsed.hostname === 'cdn.luvioiq.com' || parsed.hostname === 'app.luvioiq.com') {
          return 'https://api.luvioiq.com';
        }
        return parsed.origin;
      } catch {
        return '';
      }
    }
    return '';
  }

  private resolveAppOrigin(): string {
    const scriptSrc = this.getAttribute('data-script-src') || '';
    if (scriptSrc && typeof window !== 'undefined') {
      try {
        const parsed = new URL(scriptSrc, window.location.href);
        if (parsed.hostname === 'cdn.luvioiq.com') return 'https://app.luvioiq.com';
        return parsed.origin;
      } catch {
        return window.location.origin;
      }
    }
    return typeof window !== 'undefined' ? window.location.origin : '';
  }

  private resolveMediaUrl(raw?: string): string {
    if (!raw) return '';
    if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('data:') || raw.startsWith('blob:')) {
      return raw;
    }
    const base = this.resolveApiBase();
    if (raw.startsWith('/api/')) {
      return base ? `${base}${raw}` : raw;
    }
    if (raw.startsWith('/')) {
      return `${this.resolveAppOrigin()}${raw}`;
    }
    return raw;
  }

  private loadError = '';

  private async loadAndRender() {
    const type = this.resolveType();
    const idOrSlug = this.resolveId();
    const apiBase = this.resolveApiBase();
    this.loadError = '';

    if (type === '3d') {
      ensureModelViewerLoaded();
    }

    this.renderLoading();

    const endpoint =
      type === 'tour'
        ? `${apiBase}/api/v1/public/tours/${encodeURIComponent(idOrSlug)}`
        : type === '3d'
          ? `${apiBase}/api/v1/public/3d/${encodeURIComponent(idOrSlug)}`
          : type === 'social'
            ? `${apiBase}/api/v1/public/social/${encodeURIComponent(idOrSlug)}`
            : type === 'video'
              ? `${apiBase}/api/v1/public/videos/${encodeURIComponent(idOrSlug)}`
              : `${apiBase}/api/v1/public/embeds/${encodeURIComponent(idOrSlug)}`;

    try {
      const res = await fetch(endpoint);
      if (!res.ok) {
        if (this.getAttribute('data-preview') === 'demo') {
          this.payload = this.fallbackPayload(idOrSlug, type);
        } else {
          this.payload = null;
          this.loadError =
            res.status === 404
              ? `No published ${type} widget found for "${idOrSlug}".`
              : `Unable to load widget (HTTP ${res.status}).`;
        }
      } else {
        this.payload = (await res.json()) as EmbedResponse;
        if (!this.trackedView && this.getAttribute('data-preview') !== 'demo') {
          this.trackedView = true;
          this.trackEvent(type, idOrSlug, 'view');
        }
      }
    } catch {
      if (this.getAttribute('data-preview') === 'demo') {
        this.payload = this.fallbackPayload(idOrSlug, type);
      } else {
        this.payload = null;
        this.loadError = `Could not connect to LuvioIQ API to load "${idOrSlug}".`;
      }
    }

    if (this.payload?.brandKit) {
      ensureGoogleFontLoaded(this.payload.brandKit.headingFont);
      ensureGoogleFontLoaded(this.payload.brandKit.bodyFont);
    }

    this.setupFomoTimer();
    this.render();
  }

  private setupFomoTimer() {
    if (this.fomoTimer !== null) {
      window.clearInterval(this.fomoTimer);
      this.fomoTimer = null;
    }
    const layout =
      this.getAttribute('data-layout') || this.getAttribute('layout') || 'bento';
    const items = this.payload?.testimonials ?? [];
    if (this.resolveType() === 'testimonials' && layout === 'fomo' && items.length > 1) {
      this.fomoTimer = window.setInterval(() => {
        if (!this.fomoDismissed) {
          this.fomoIdx = (this.fomoIdx + 1) % items.length;
          this.render();
        }
      }, 6000);
    }
  }

  private trackEvent(
    widgetType: string,
    targetSlug: string,
    eventName: 'view' | 'play' | 'step_complete' | 'ar_open' | 'cta_click',
  ) {
    if (this.getAttribute('data-preview') === 'demo') return;
    const apiBase = this.resolveApiBase();
    try {
      void fetch(`${apiBase}/api/v1/public/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({
          workspaceSlug: this.payload?.workspace?.slug || '',
          widgetType,
          targetSlug,
          eventName,
        }),
      }).catch(() => undefined);
    } catch {
      // ignore analytics errors
    }
  }

  private fallbackPayload(slug: string, type: 'testimonials' | 'tour' | '3d' | 'social' | 'video'): EmbedResponse {
    return {
      workspace: { name: 'LuvioIQ', slug },
      brandKit: {
        primaryColor: '#2563EB',
        secondaryColor: '#10B981',
        bgColor: '#0A0A0B',
        textColor: '#FAFAFA',
        headingFont: 'Plus Jakarta Sans',
        bodyFont: 'Inter',
      },
      plan_tier: 'free',
      showPoweredBy: true,
      testimonials:
        type === 'testimonials'
          ? [
              {
                id: '1',
                authorName: 'Elena Vance',
                authorRole: 'VP of Growth',
                authorCompany: 'Northstar Cloud',
                rating: 5,
                content:
                  'Replacing static screenshots with interactive proof lifted demo conversion by 38%.',
              },
              {
                id: '2',
                authorName: 'Rohan Mehta',
                authorRole: 'Founder',
                authorCompany: 'Kinetix Hardware',
                rating: 5,
                content: 'Zero CSS clashes on our storefront and higher buyer engagement.',
              },
              {
                id: '3',
                authorName: 'Clara Lindqvist',
                authorRole: 'Head of Content',
                authorCompany: 'NordicPay',
                rating: 5,
                content: 'Every creative stays strictly on-brand with minimal manual effort.',
              },
            ]
          : undefined,
      tour:
        type === 'tour'
          ? {
              id: 'tour-1',
              title: 'Interactive Walkthrough',
              slug,
              frame_style: 'browser',
              steps: [
                {
                  id: 's1',
                  x_percent: 28,
                  y_percent: 36,
                  zoom_scale: 1.3,
                  title: 'Revenue Overview',
                  description: 'Track retention and expansion metrics in real time.',
                  cta_text: 'Next step',
                },
                {
                  id: 's2',
                  x_percent: 68,
                  y_percent: 58,
                  zoom_scale: 1.4,
                  title: 'Cohort Filter',
                  description: 'Compare segments side by side.',
                  cta_text: 'Restart',
                },
              ],
            }
          : undefined,
      showcase3d:
        type === '3d'
          ? {
              id: 'sc-1',
              title: 'Interactive 3D Product',
              slug,
              modelUrl: 'https://modelviewer.dev/shared-assets/models/Astronaut.glb',
              variant: 'split_ecommerce',
              price_label: '$1,290',
              buy_now_url: '#',
              color_swatches: [
                { name: 'Titanium', hex: '#94A3B8' },
                { name: 'Cobalt', hex: '#2563EB' },
              ],
              hotspots: [
                {
                  position: '0.02m 1.62m 0.22m',
                  normal: '0m 1m 0m',
                  label: 'Optical Visor',
                  detail: 'Protective optical polycarbonate shield',
                },
              ],
            }
          : undefined,
    };
  }

  private renderLoading() {
    const layout =
      this.getAttribute('data-layout') || this.getAttribute('layout') || 'bento';
    if (layout === 'fomo') {
      this.shadow.innerHTML = '';
      return;
    }
    this.shadow.innerHTML = `
      <style>
        :host { display: block; container-type: inline-size; }
        .sc-skeleton {
          padding: 20px;
          border-radius: 8px;
          background: #111113;
          border: 1px solid #27272a;
        }
        .sc-bar {
          height: 14px;
          border-radius: 4px;
          background: #27272a;
          margin-bottom: 10px;
        }
      </style>
      <div class="sc-skeleton">
        <div class="sc-bar" style="width:38%"></div>
        <div class="sc-bar" style="width:100%;height:96px;margin-bottom:0"></div>
      </div>
    `;
  }

  private render() {
    if (!this.payload) {
      if (this.loadError) {
        this.shadow.innerHTML = `
          <style>
            :host { all: initial; display: block; font-family: system-ui, -apple-system, sans-serif; }
            .sc-err {
              padding: 16px;
              border-radius: 8px;
              border: 1px solid #27272A;
              background: #111113;
              color: #A1A1AA;
              font-size: 12px;
            }
          </style>
          <div class="sc-err">${escapeHtml(this.loadError)}</div>
        `;
      }
      return;
    }
    const type = this.resolveType();
    const {
      workspace,
      brandKit,
      testimonials = [],
      tour,
      showcase3d,
      socialDeck,
      video,
      plan_tier,
      showPoweredBy,
    } = this.payload;
    const layout =
      this.getAttribute('data-layout') || this.getAttribute('layout') || 'bento';

    const primary = brandKit.primaryColor || '#2563EB';
    const secondary = brandKit.secondaryColor || '#10B981';
    const bg = brandKit.bgColor || '#0A0A0B';
    const text = brandKit.textColor || '#FAFAFA';
    const headingFont = brandKit.headingFont || 'Plus Jakarta Sans';
    const bodyFont = brandKit.bodyFont || 'Inter';

    const isFreePlan = plan_tier ? plan_tier === 'free' : showPoweredBy !== false;

    if (type === 'testimonials' && layout === 'fomo') {
      if (this.fomoDismissed || testimonials.length === 0) {
        this.shadow.innerHTML = '';
        return;
      }
      const item = testimonials[this.fomoIdx % testimonials.length];
      this.shadow.innerHTML = `
        <style>
          :host {
            all: initial;
            font-family: "${escapeHtml(bodyFont)}", system-ui, -apple-system, sans-serif;
          }
          * { box-sizing: border-box; }
          .sc-fomo {
            position: fixed;
            left: 20px;
            bottom: 20px;
            z-index: 999999;
            width: min(340px, calc(100vw - 40px));
            background: #111113;
            color: #fafafa;
            border: 1px solid #27272a;
            border-radius: 8px;
            padding: 14px 16px;
            box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
          }
          .sc-fomo-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
          }
          .sc-fomo-stars { color: #fbbf24; font-size: 12px; letter-spacing: 1px; }
          .sc-fomo-close {
            background: transparent;
            border: none;
            color: #71717a;
            font-size: 16px;
            line-height: 1;
            cursor: pointer;
            padding: 2px 4px;
          }
          .sc-fomo-close:hover { color: #fafafa; }
          .sc-fomo-quote {
            margin: 8px 0 0;
            font-size: 12.5px;
            line-height: 1.5;
            color: #e4e4e7;
          }
          .sc-fomo-meta {
            margin-top: 8px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            font-size: 11px;
            color: #a1a1aa;
          }
          .sc-fomo-author { font-weight: 600; color: #ffffff; }
        </style>
        <aside class="sc-fomo" role="status" aria-live="polite">
          <div class="sc-fomo-top">
            <span class="sc-fomo-stars">${'★'.repeat(Math.max(1, Math.min(5, item.rating)))}</span>
            <button class="sc-fomo-close" data-fomo-close="true" aria-label="Close">×</button>
          </div>
          <p class="sc-fomo-quote">“${escapeHtml(item.content)}”</p>
          <div class="sc-fomo-meta">
            <span><span class="sc-fomo-author">${escapeHtml(item.authorName)}</span> · ${escapeHtml(item.authorCompany || item.authorRole)}</span>
            ${isFreePlan ? `<a href="https://luvioiq.com" target="_blank" rel="noreferrer" style="color:#71717a;text-decoration:none">LuvioIQ</a>` : ''}
          </div>
        </aside>
      `;

      const closeBtn = this.shadow.querySelector<HTMLButtonElement>('[data-fomo-close]');
      closeBtn?.addEventListener('click', () => {
        this.fomoDismissed = true;
        this.render();
      });
      return;
    }

    const styles = `
      <style>
        :host {
          display: block;
          container-type: inline-size;
          all: initial;
          --brand-primary: ${escapeHtml(primary)};
          --brand-secondary: ${escapeHtml(secondary)};
          --brand-bg: ${escapeHtml(bg)};
          --brand-text: ${escapeHtml(text)};
          --brand-font-heading: "${escapeHtml(headingFont)}", system-ui, -apple-system, sans-serif;
          --brand-font-body: "${escapeHtml(bodyFont)}", system-ui, -apple-system, sans-serif;
          font-family: var(--brand-font-body);
        }
        * { box-sizing: border-box; }
        .sc-root {
          container-type: inline-size;
          background: var(--brand-bg);
          color: var(--brand-text);
          border: 1px solid #27272A;
          border-radius: 8px;
          padding: 16px;
          font-family: var(--brand-font-body);
        }
        @container (min-width: 560px) { .sc-root { padding: 20px; } }
        .sc-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 16px;
          padding-bottom: 12px;
          border-bottom: 1px solid #27272A;
        }
        .sc-title {
          margin: 0;
          font-family: var(--brand-font-heading);
          font-size: 15px;
          font-weight: 600;
          color: var(--brand-text);
        }
        .sc-grid { display: grid; grid-template-columns: 1fr; gap: 12px; }
        @container (min-width: 560px) {
          .sc-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .sc-bento-lead { grid-column: span 2; }
        }
        @container (min-width: 860px) {
          .sc-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        }
        .sc-masonry { column-count: 1; column-gap: 12px; }
        @container (min-width: 560px) { .sc-masonry { column-count: 2; } }
        @container (min-width: 860px) { .sc-masonry { column-count: 3; } }
        .sc-masonry .sc-card { break-inside: avoid; margin-bottom: 12px; }
        .sc-marquee-viewport { overflow: hidden; width: 100%; position: relative; }
        .sc-marquee-track {
          display: flex;
          gap: 12px;
          width: max-content;
          animation: sc-marquee-scroll 28s linear infinite;
        }
        .sc-marquee-viewport:hover .sc-marquee-track { animation-play-state: paused; }
        @keyframes sc-marquee-scroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .sc-marquee-track .sc-card { width: 270px; flex: 0 0 auto; }
        .sc-video { width: 100%; max-height: 180px; border-radius: 6px; background: #000; object-fit: cover; margin-top: 8px; }
        .sc-avatar { width: 28px; height: 28px; border-radius: 9999px; object-fit: cover; border: 1px solid #27272A; flex-shrink: 0; }
        .sc-avatar-fallback {
          width: 28px; height: 28px; border-radius: 9999px; background: var(--brand-primary);
          color: #fff; font-size: 11px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .sc-card-author-row { display: flex; align-items: center; gap: 8px; }
        .sc-checklist { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 12px; border-bottom: 1px solid #27272A; background: #0A0A0B; }
        .sc-check-tab {
          background: #18181b; color: #a1a1aa; border: 1px solid #27272A; border-radius: 999px;
          padding: 4px 10px; font-size: 11px; cursor: pointer;
        }
        .sc-check-tab[data-active="true"] {
          background: var(--brand-primary); color: #fff; border-color: var(--brand-primary);
        }
        .sc-card {
          background: #111113;
          border: 1px solid #27272A;
          border-radius: 8px;
          padding: 14px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 12px;
        }
        .sc-stars { color: #fbbf24; font-size: 13px; letter-spacing: 2px; }
        .sc-quote { margin: 0; font-size: 13px; line-height: 1.55; color: #e4e4e7; }
        .sc-author { font-size: 12px; font-weight: 600; color: #ffffff; font-family: var(--brand-font-heading); }
        .sc-role { font-size: 11px; color: #a1a1aa; }
        .sc-btn {
          background: var(--brand-primary);
          color: #ffffff;
          border: none;
          border-radius: 6px;
          padding: 7px 14px;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          text-decoration: none;
          display: inline-block;
        }
        .sc-nav-btn {
          background: #18181b;
          color: #e4e4e7;
          border: 1px solid #27272a;
          border-radius: 6px;
          padding: 4px 10px;
          font-size: 12px;
          cursor: pointer;
        }
        .sc-tour-frame {
          border: 1px solid #27272A;
          border-radius: 8px;
          overflow: hidden;
          background: #111113;
        }
        .sc-tour-stage {
          position: relative;
          height: 240px;
          overflow: hidden;
          background: #0A0A0B;
        }
        @container (min-width: 600px) { .sc-tour-stage { height: 340px; } }
        .sc-tour-layer {
          position: relative;
          width: 100%;
          height: 100%;
          transition: transform 0.45s ease-out;
          will-change: transform;
        }
        .sc-blur-box {
          position: absolute;
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          background: rgba(10, 10, 11, 0.25);
          border-radius: 4px;
          pointer-events: none;
        }
        .sc-pin {
          position: absolute;
          transform: translate(-50%, -50%);
          width: 26px;
          height: 26px;
          border-radius: 9999px;
          border: 2px solid #fff;
          background: var(--brand-primary);
          color: #fff;
          font-weight: 600;
          font-size: 12px;
          cursor: pointer;
        }
        .sc-tour-bar {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 10px;
          padding: 14px 16px;
          border-top: 1px solid #27272A;
          background: #111113;
        }
        @container (min-width: 520px) {
          .sc-tour-bar { flex-direction: row; align-items: center; justify-content: space-between; }
        }
        .sc-3d-split {
          display: grid;
          grid-template-columns: 1fr;
          border: 1px solid #27272A;
          border-radius: 8px;
          overflow: hidden;
        }
        @container (min-width: 640px) { .sc-3d-split { grid-template-columns: 7fr 5fr; } }
        .sc-swatches { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
        .sc-swatch-btn {
          width: 24px;
          height: 24px;
          border-radius: 9999px;
          border: 2px solid #27272A;
          cursor: pointer;
        }
        .sc-swatch-btn[data-active="true"] { border-color: #ffffff; }
        .sc-powered { margin-top: 14px; display: flex; justify-content: flex-end; }
        .sc-powered a { font-size: 11px; color: #71717a; text-decoration: none; }
        .sc-powered a:hover { color: #d4d4d8; }
      </style>
    `;

    const cardHtml = (t: EmbedTestimonial, extraClass = '') => {
      const avatarSrc = this.resolveMediaUrl(t.avatarUrl);
      const videoSrc = this.resolveMediaUrl(t.videoUrl);
      const initial = (t.authorName || 'A').trim().charAt(0).toUpperCase();
      return `
      <article class="sc-card ${extraClass}">
        <div>
          <div class="sc-stars">${'★'.repeat(Math.max(1, Math.min(5, t.rating)))}</div>
          ${videoSrc ? `<video class="sc-video" src="${escapeHtml(videoSrc)}" controls playsinline preload="metadata"></video>` : ''}
          ${t.content ? `<p class="sc-quote" style="margin-top:8px">“${escapeHtml(t.content)}”</p>` : ''}
        </div>
        <div class="sc-card-author-row">
          ${avatarSrc ? `<img class="sc-avatar" src="${escapeHtml(avatarSrc)}" alt="${escapeHtml(t.authorName)}" />` : `<div class="sc-avatar-fallback">${escapeHtml(initial)}</div>`}
          <div>
            <div class="sc-author">${escapeHtml(t.authorName)}</div>
            <div class="sc-role">${escapeHtml(t.authorRole)}${t.authorCompany ? ` · ${escapeHtml(t.authorCompany)}` : ''}</div>
          </div>
        </div>
      </article>`;
    };

    let headingTitle = `${workspace?.name || 'Customer'} Testimonials`;
    let bodyHtml = '';

    if (type === 'tour' && tour) {
      headingTitle = tour.title;
      const steps = tour.steps || [];
      const current = steps[this.activeTourStep % Math.max(1, steps.length)];
      const zoom = current ? Math.max(1, current.zoom_scale || 1) : 1;
      const panX = current && zoom > 1 ? (50 - current.x_percent) * 0.45 : 0;
      const panY = current && zoom > 1 ? (50 - current.y_percent) * 0.45 : 0;
      const blursHtml = (current?.blur_regions ?? [])
        .map(
          (b) =>
            `<div class="sc-blur-box" style="left:${Number(b.x_percent)}%;top:${Number(b.y_percent)}%;width:${Number(b.width_percent)}%;height:${Number(b.height_percent)}%"></div>`,
        )
        .join('');

      const checklistHtml =
        tour.frame_style === 'checklist'
          ? `<div class="sc-checklist">${steps
              .map(
                (s, idx) =>
                  `<button class="sc-check-tab" data-step-index="${idx}" data-active="${idx === this.activeTourStep % Math.max(1, steps.length) ? 'true' : 'false'}">${idx + 1}. ${escapeHtml(s.title)}</button>`,
              )
              .join('')}</div>`
          : '';

      const stepImg = this.resolveMediaUrl(current?.imageUrl);
      const hasExternalCta = Boolean(current?.cta_url && current.cta_url !== '#');

      bodyHtml = `
        <div class="sc-tour-frame" style="${tour.frame_style === 'mobile' ? 'max-width:360px;margin:0 auto;' : ''}">
          ${
            tour.frame_style === 'browser'
              ? `<div style="padding:8px 12px;border-bottom:1px solid #27272A;display:flex;gap:6px;background:#0A0A0B">
                   <span style="width:9px;height:9px;border-radius:99px;background:#3f3f46"></span>
                   <span style="width:9px;height:9px;border-radius:99px;background:#3f3f46"></span>
                   <span style="width:9px;height:9px;border-radius:99px;background:#3f3f46"></span>
                 </div>`
              : ''
          }
          ${checklistHtml}
          <div class="sc-tour-stage">
            <div class="sc-tour-layer" style="transform:translate3d(${panX}%,${panY}%,0) scale(${zoom})">
              ${
                stepImg
                  ? `<img src="${escapeHtml(stepImg)}" alt="${escapeHtml(current.title)}" style="width:100%;height:100%;object-fit:cover" />`
                  : `<div style="width:100%;height:100%;padding:20px;display:grid;grid-template-columns:1fr 2fr;gap:12px">
                       <div style="border:1px solid #27272A;border-radius:6px;background:#111113"></div>
                       <div style="border:1px solid #27272A;border-radius:6px;background:#111113"></div>
                     </div>`
              }
              ${blursHtml}
              ${steps
                .map(
                  (s, idx) =>
                    `<button class="sc-pin" data-step-index="${idx}" style="left:${Number(s.x_percent)}%;top:${Number(s.y_percent)}%">${idx + 1}</button>`,
                )
                .join('')}
            </div>
          </div>
          ${
            current
              ? `<div class="sc-tour-bar">
                   <div>
                     <div class="sc-author">${this.activeTourStep + 1}/${steps.length} · ${escapeHtml(current.title)}</div>
                     <div class="sc-role" style="margin-top:4px">${escapeHtml(current.description)}</div>
                   </div>
                   <div style="display:flex;gap:8px;align-items:center">
                     ${hasExternalCta ? `<a class="sc-nav-btn" style="text-decoration:none" href="${escapeHtml(current.cta_url!)}" target="_blank" rel="noopener noreferrer">${escapeHtml(current.cta_text || 'Learn more')}</a>` : ''}
                     <button class="sc-btn" data-next-step="true">${hasExternalCta ? 'Next Step' : escapeHtml(current.cta_text || 'Next')}</button>
                   </div>
                 </div>`
              : ''
          }
        </div>
      `;
    } else if (type === '3d' && showcase3d) {
      headingTitle = showcase3d.title;
      const modelSrc =
        this.resolveMediaUrl(showcase3d.modelUrl) ||
        `${this.resolveAppOrigin()}/models/studio-headphones.glb`;
      const posterSrc = this.resolveMediaUrl(showcase3d.posterUrl);
      const stageBg = showcase3d.variant === 'studio_light' ? '#F4F4F5' : '#0A0A0B';
      const swatches = showcase3d.color_swatches ?? [];
      if (!this.activeSwatchHex && swatches.length > 0) {
        this.activeSwatchHex = swatches[0].hex;
      }
      const swatchesHtml =
        swatches.length > 0
          ? `<div class="sc-swatches">${swatches
              .map(
                (sw) =>
                  `<button class="sc-swatch-btn" data-swatch-hex="${escapeHtml(sw.hex)}" data-active="${this.activeSwatchHex === sw.hex ? 'true' : 'false'}" title="${escapeHtml(sw.name)}" style="background:${escapeHtml(sw.hex)}"></button>`,
              )
              .join('')}</div>`
          : '';

      const hotspotsHtml = (showcase3d.hotspots || [])
        .map(
          (hs, idx) =>
            `<button slot="hotspot-${idx}" data-position="${escapeHtml(hs.position)}" data-normal="${escapeHtml(hs.normal || '0m 1m 0m')}" style="border:1px solid #27272A;background:#111113;color:#fff;padding:4px 8px;border-radius:6px;font-size:11px">${escapeHtml(hs.label)}</button>`,
        )
        .join('');

      const arViewUrl = `${this.resolveAppOrigin()}/view/3d/${encodeURIComponent(showcase3d.slug)}?ar=1`;

      const viewerHtml = `
        <div style="height:320px;background:${stageBg};position:relative">
          <model-viewer
            id="sc-mv"
            src="${escapeHtml(modelSrc)}"
            ${posterSrc ? `poster="${escapeHtml(posterSrc)}"` : ''}
            alt="${escapeHtml(showcase3d.title)}"
            ar
            ar-modes="webxr scene-viewer quick-look"
            camera-controls
            auto-rotate
            style="width:100%;height:100%"
          >${hotspotsHtml}</model-viewer>
          <a href="${escapeHtml(arViewUrl)}" data-ar-open="true" target="_blank" rel="noopener noreferrer" style="position:absolute;right:10px;bottom:10px;background:rgba(17,17,19,0.85);color:#fff;border:1px solid #27272A;border-radius:6px;padding:4px 9px;font-size:11px;text-decoration:none">View in AR</a>
        </div>
      `;

      const hotspotDetailsHtml =
        (showcase3d.hotspots || []).length > 0
          ? `<div class="sc-role" style="margin-top:12px">${(showcase3d.hotspots || []).map((h) => `• <strong style="color:#e4e4e7">${escapeHtml(h.label)}</strong>: ${escapeHtml(h.detail)}`).join('<br/>')}</div>`
          : '';

      bodyHtml =
        showcase3d.variant === 'split_ecommerce'
          ? `<div class="sc-3d-split">
               ${viewerHtml}
               <div style="padding:20px;background:#111113;display:flex;flex-direction:column;justify-content:space-between">
                 <div>
                   <div class="sc-title">${escapeHtml(showcase3d.title)}</div>
                   ${showcase3d.price_label ? `<div style="font-size:20px;font-weight:700;margin-top:8px">${escapeHtml(showcase3d.price_label)}</div>` : ''}
                   ${swatchesHtml}
                   ${hotspotDetailsHtml}
                 </div>
                 <a class="sc-btn" data-cta-track="true" style="text-align:center;margin-top:16px" href="${escapeHtml(showcase3d.buy_now_url || '#')}" target="_blank" rel="noreferrer">Buy Now</a>
               </div>
             </div>`
          : `<div style="border:1px solid #27272A;border-radius:8px;overflow:hidden">${viewerHtml}</div>${swatchesHtml}${hotspotDetailsHtml}`;
    } else if (type === 'social' && socialDeck) {
      headingTitle = socialDeck.title || 'Featured Carousel';
      const slides = socialDeck.slides || [];
      const current = slides[this.activeSocialSlide % Math.max(1, slides.length)];
      bodyHtml = current
        ? `
          <div class="sc-card" style="max-width:440px;margin:0 auto;padding:24px;border-color:${primary}44">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <span style="background:${primary};color:#fff;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:700;text-transform:uppercase">${escapeHtml(current.badge || 'Highlight')}</span>
              <span class="sc-role">${(this.activeSocialSlide % slides.length) + 1} / ${slides.length}</span>
            </div>
            ${current.metricValue ? `<div style="font-size:32px;font-weight:800;color:${primary};margin-top:12px">${escapeHtml(current.metricValue)} <span style="font-size:13px;font-weight:500;color:${text}">${escapeHtml(current.metricLabel || '')}</span></div>` : ''}
            <div style="font-size:18px;font-weight:700;margin-top:10px;color:${text}">${escapeHtml(current.headline)}</div>
            <p class="sc-quote" style="margin-top:8px">${escapeHtml(current.body)}</p>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;padding-top:12px;border-top:1px solid #27272A">
              <div style="display:flex;gap:6px">
                <button class="sc-nav-btn" data-social-prev="true">Prev</button>
                <button class="sc-nav-btn" data-social-next="true">Next</button>
              </div>
              <span style="font-size:12px;font-weight:600;color:${primary}">${escapeHtml(current.ctaText || 'Learn more')} →</span>
            </div>
          </div>
        `
        : '<div class="sc-role">No slides in carousel.</div>';
    } else if (type === 'video' && video) {
      headingTitle = video.title || 'Short-Form Video Reel';
      const videoSrc = this.resolveMediaUrl(video.exportedUrl || video.bgMediaUrl);
      const firstSeg = video.script_segments?.[0];
      bodyHtml = `
        <div class="sc-card" style="max-width:340px;margin:0 auto;padding:14px">
          ${
            videoSrc
              ? `<video class="sc-video" style="height:420px" src="${escapeHtml(videoSrc)}" controls playsinline preload="metadata"></video>`
              : `<div style="height:320px;border-radius:8px;background:linear-gradient(145deg,#111113,${primary}33);display:flex;align-items:center;justify-content:center;padding:24px;text-align:center">
                   <div>
                     <div style="font-size:16px;font-weight:700;color:#fff">${escapeHtml(firstSeg?.text || video.title)}</div>
                     <div style="margin-top:10px;font-size:12px;color:#a1a1aa">${video.script_segments.length} timed captions ready</div>
                   </div>
                 </div>`
          }
        </div>
      `;
    } else if (layout === 'carousel' && testimonials.length > 0) {
      const current = testimonials[this.activeCarouselIdx % testimonials.length];
      bodyHtml = `
        <div class="sc-card">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div class="sc-stars">${'★'.repeat(Math.max(1, Math.min(5, current.rating)))}</div>
            <div style="display:flex;gap:6px">
              <button class="sc-nav-btn" data-carousel-prev="true">Prev</button>
              <button class="sc-nav-btn" data-carousel-next="true">Next</button>
            </div>
          </div>
          ${current.videoUrl ? `<video class="sc-video" src="${escapeHtml(this.resolveMediaUrl(current.videoUrl))}" controls playsinline preload="metadata"></video>` : ''}
          <p class="sc-quote" style="font-size:15px">“${escapeHtml(current.content)}”</p>
          <div>
            <div class="sc-author">${escapeHtml(current.authorName)}</div>
            <div class="sc-role">${escapeHtml(current.authorRole)} · ${escapeHtml(current.authorCompany)}</div>
          </div>
        </div>
      `;
    } else if (layout === 'marquee' && testimonials.length > 0) {
      const trackCards = [...testimonials, ...testimonials].map((t) => cardHtml(t)).join('');
      bodyHtml = `<div class="sc-marquee-viewport"><div class="sc-marquee-track">${trackCards}</div></div>`;
    } else if (layout === 'masonry') {
      bodyHtml = `<div class="sc-masonry">${testimonials.map((t) => cardHtml(t)).join('')}</div>`;
    } else if (layout === 'minimal') {
      bodyHtml = `<div class="sc-grid">${testimonials.map((t) => cardHtml(t)).join('')}</div>`;
    } else {
      bodyHtml = `<div class="sc-grid">${testimonials
        .map((t, i) => cardHtml(t, i === 0 ? 'sc-bento-lead' : ''))
        .join('')}</div>`;
    }

    this.shadow.innerHTML = `
      ${styles}
      <section class="sc-root">
        <header class="sc-header">
          <h3 class="sc-title">${escapeHtml(headingTitle)}</h3>
        </header>
        ${bodyHtml}
        ${
          isFreePlan
            ? `<div class="sc-powered"><a href="https://luvioiq.com" target="_blank" rel="noreferrer">Powered by LuvioIQ</a></div>`
            : ''
        }
      </section>
    `;

    this.shadow.querySelectorAll<HTMLButtonElement>('[data-step-index]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTourStep = Number(btn.dataset.stepIndex ?? 0);
        this.render();
      });
    });

    const nextStepBtn = this.shadow.querySelector<HTMLButtonElement>('[data-next-step]');
    if (nextStepBtn && tour) {
      nextStepBtn.addEventListener('click', () => {
        const steps = tour.steps || [];
        if (steps.length > 0) {
          if (this.activeTourStep === steps.length - 1) {
            this.trackEvent('tour', this.resolveId(), 'step_complete');
          }
          this.activeTourStep = (this.activeTourStep + 1) % steps.length;
          this.render();
        }
      });
    }

    const prevSocial = this.shadow.querySelector<HTMLButtonElement>('[data-social-prev]');
    const nextSocial = this.shadow.querySelector<HTMLButtonElement>('[data-social-next]');
    const slideCount = socialDeck?.slides?.length ?? 0;
    if (prevSocial && slideCount > 0) {
      prevSocial.addEventListener('click', () => {
        this.activeSocialSlide = (this.activeSocialSlide - 1 + slideCount) % slideCount;
        this.render();
      });
    }
    if (nextSocial && slideCount > 0) {
      nextSocial.addEventListener('click', () => {
        this.activeSocialSlide = (this.activeSocialSlide + 1) % slideCount;
        this.render();
      });
    }

    this.shadow.querySelectorAll('video').forEach((vid) => {
      vid.addEventListener('play', () => this.trackEvent(type, this.resolveId(), 'play'), { once: true });
    });
    this.shadow.querySelectorAll('[data-ar-open]').forEach((el) => {
      el.addEventListener('click', () => this.trackEvent('3d', this.resolveId(), 'ar_open'));
    });
    this.shadow.querySelectorAll('[data-cta-track]').forEach((el) => {
      el.addEventListener('click', () => this.trackEvent(type, this.resolveId(), 'cta_click'));
    });

    const prevCar = this.shadow.querySelector<HTMLButtonElement>('[data-carousel-prev]');
    const nextCar = this.shadow.querySelector<HTMLButtonElement>('[data-carousel-next]');
    if (prevCar && testimonials.length > 0) {
      prevCar.addEventListener('click', () => {
        this.activeCarouselIdx =
          (this.activeCarouselIdx - 1 + testimonials.length) % testimonials.length;
        this.render();
      });
    }
    if (nextCar && testimonials.length > 0) {
      nextCar.addEventListener('click', () => {
        this.activeCarouselIdx = (this.activeCarouselIdx + 1) % testimonials.length;
        this.render();
      });
    }

    const mvEl = this.shadow.getElementById('sc-mv') as ModelViewerElement | null;
    if (mvEl) {
      const applyActiveSwatch = () => {
        const mat = mvEl.model?.materials?.[0]?.pbrMetallicRoughness;
        if (mat && this.activeSwatchHex) {
          mat.setBaseColorFactor(hexToRgbaFactor(this.activeSwatchHex));
        }
      };
      mvEl.addEventListener('load', applyActiveSwatch);
      applyActiveSwatch();
    }

    this.shadow.querySelectorAll<HTMLButtonElement>('[data-swatch-hex]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hex = btn.dataset.swatchHex || '';
        this.activeSwatchHex = hex;
        const mv = this.shadow.getElementById('sc-mv') as ModelViewerElement | null;
        const mat = mv?.model?.materials?.[0]?.pbrMetallicRoughness;
        if (mat && hex) {
          mat.setBaseColorFactor(hexToRgbaFactor(hex));
        }
        this.shadow.querySelectorAll<HTMLButtonElement>('[data-swatch-hex]').forEach((b) => {
          b.setAttribute('data-active', b.dataset.swatchHex === hex ? 'true' : 'false');
        });
      });
    });
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('luvioiq-embed')) {
  customElements.define('luvioiq-embed', LuvioIQEmbedElement);
}

function mountScriptEmbeds() {
  const scripts = Array.from(
    document.querySelectorAll<HTMLScriptElement>(
      'script[data-type][data-id]:not([data-luvioiq-mounted])',
    ),
  );
  for (const script of scripts) {
    script.setAttribute('data-luvioiq-mounted', 'true');
    const el = document.createElement('luvioiq-embed');
    const type = script.getAttribute('data-type') || 'testimonials';
    const id = script.getAttribute('data-id') || '';
    const layout = script.getAttribute('data-layout') || script.getAttribute('layout');
    const apiBase = script.getAttribute('data-api-base') || script.getAttribute('api-base');

    el.setAttribute('data-type', type);
    el.setAttribute('data-id', id);
    if (layout) el.setAttribute('data-layout', layout);
    if (apiBase) el.setAttribute('data-api-base', apiBase);
    if (script.src) el.setAttribute('data-script-src', script.src);

    script.parentNode?.insertBefore(el, script.nextSibling);
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountScriptEmbeds);
  } else {
    mountScriptEmbeds();
  }
}
