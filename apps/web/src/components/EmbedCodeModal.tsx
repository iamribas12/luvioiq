import { useEffect, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  ExternalLink,
  Monitor,
  QrCode,
  Smartphone,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  PLATFORMS,
  PLATFORM_GUIDES,
  PlatformLogoMark,
  buildEmbedSnippet,
} from './PlatformIntegrations';
import { useToast } from './ToastProvider';
import type { BrandKit, StudioId, TestimonialLayoutVariant } from '../types/showcraft';

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'luvioiq-embed': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & {
          'data-type'?: string;
          'data-id'?: string;
          'data-layout'?: string;
          'data-api-base'?: string;
          'data-preview'?: string;
        },
        HTMLElement
      >;
    }
  }
}

interface EmbedCodeModalProps {
  open: boolean;
  onClose: () => void;
  studioType: StudioId;
  slug: string;
  layout?: TestimonialLayoutVariant;
  brandKit?: BrandKit;
}

export function EmbedCodeModal({
  open,
  onClose,
  studioType,
  slug,
  layout = 'bento',
  brandKit,
}: EmbedCodeModalProps) {
  const { notify } = useToast();
  const [copied, setCopied] = useState(false);
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [platform, setPlatform] = useState<string>('Shopify');

  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    if (customElements.get('luvioiq-embed')) return;
    if (document.querySelector('script[data-luvioiq-preview-loader="true"]')) return;
    const s = document.createElement('script');
    s.src = '/luvioiq-embed.js';
    s.async = true;
    s.setAttribute('data-luvioiq-preview-loader', 'true');
    document.head.appendChild(s);
  }, [open]);

  if (!open) return null;

  const dataType: 'testimonials' | 'tour' | '3d' | 'social' | 'video' =
    studioType === 'product_tour'
      ? 'tour'
      : studioType === '3d_ar'
        ? '3d'
        : studioType === 'carousel'
          ? 'social'
          : studioType === 'faceless_reel'
            ? 'video'
            : 'testimonials';

  const activeGuide = PLATFORM_GUIDES[platform] ?? PLATFORM_GUIDES.Shopify;
  const snippet = buildEmbedSnippet({
    dataType,
    slug,
    target: activeGuide.targetTag,
    layout,
  });

  const handleCopy = async () => {
    await navigator.clipboard.writeText(snippet);
    setCopied(true);
    notify(`${platform} embed code copied to clipboard`);
    setTimeout(() => setCopied(false), 1800);
  };

  const bg = brandKit?.bgColor ?? '#0A0A0B';
  const apiBase = import.meta.env.VITE_API_URL || '';
  const safeInlineLayout =
    dataType === 'testimonials' && layout === 'fomo' ? 'bento' : layout;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#27272A] bg-[#111113] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#27272A] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-[#6366F1]" />
            <h3 className="text-sm font-semibold text-white">
              Publish to Your Store or Website
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto p-5">
          {/* Platform Selector Tabs */}
          <div>
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Select Website Platform
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PLATFORMS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => setPlatform(p.name)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    platform === p.name
                      ? 'border-[#5B5FEF] bg-[#5B5FEF]/20 text-white'
                      : 'border-[#27272A] bg-[#0A0A0B] text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                  }`}
                >
                  <span className="flex h-4 w-4 items-center justify-center rounded bg-white p-0.5">
                    <PlatformLogoMark id={p.name} />
                  </span>
                  <span>{p.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 3-Step Platform Setup Guide + Copy Code */}
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#27272A] bg-[#0A0A0B] p-4 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-5">
              <div className="text-xs font-semibold text-white">{activeGuide.heading}</div>
              <div className="text-[11px] text-zinc-400">{activeGuide.where}</div>
              <ol className="space-y-1.5 pt-1">
                {activeGuide.steps.map((step, i) => (
                  <li key={step} className="flex items-start gap-2 text-[11px] text-zinc-300">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#5B5FEF]/20 text-[9px] font-bold text-[#818CF8]">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="flex flex-col justify-between gap-2.5 lg:col-span-7">
              <pre className="overflow-x-auto whitespace-pre-wrap break-all rounded-lg border border-[#27272A] bg-[#111113] px-3.5 py-3 font-mono text-[11px] leading-relaxed text-indigo-200">
                {snippet}
              </pre>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-zinc-400">
                  Matches your workspace Brand Kit and mobile layout automatically.
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#5B5FEF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#4F46E5]"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied Code' : 'Copy Embed Code'}
                </button>
              </div>
            </div>
          </div>

          {/* Live Responsive Preview Toggle (Desktop / Mobile) */}
          <div className="rounded-xl border border-[#27272A] bg-[#0A0A0B] p-4">
            <div className="mb-3 flex items-center justify-between border-b border-[#27272A] pb-2.5">
              <span className="text-xs font-medium text-zinc-300">
                Live Preview on {platform}
              </span>
              <div className="inline-flex rounded-md border border-[#27272A] bg-[#111113] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setViewport('desktop')}
                  className={`inline-flex items-center gap-1 rounded px-2.5 py-1 ${
                    viewport === 'desktop' ? 'bg-zinc-800 text-white' : 'text-zinc-400'
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" />
                  Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('mobile')}
                  className={`inline-flex items-center gap-1 rounded px-2.5 py-1 ${
                    viewport === 'mobile' ? 'bg-zinc-800 text-white' : 'text-zinc-400'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  Mobile
                </button>
              </div>
            </div>

            <div className="flex justify-center overflow-x-auto py-1">
              <div
                className="rounded-lg border border-[#27272A] p-4 transition-all duration-200"
                style={{
                  width: viewport === 'mobile' ? '330px' : '100%',
                  backgroundColor: bg,
                }}
              >
                <div className="space-y-3">
                  <luvioiq-embed
                    key={`${dataType}-${slug}-${safeInlineLayout}`}
                    data-type={dataType}
                    data-id={slug}
                    data-layout={safeInlineLayout}
                    data-api-base={apiBase}
                    data-preview="demo"
                  />

                  {dataType === 'testimonials' && layout === 'fomo' && (
                    <p className="text-[11px] text-zinc-400">
                      FOMO Toast floats pinned in the bottom-left corner on live sites (shown inline above).
                    </p>
                  )}

                  {dataType === '3d' && (
                    <div className="flex flex-wrap items-center gap-4 rounded-md border border-[#27272A] bg-[#111113] p-3.5">
                      <div className="shrink-0 overflow-hidden rounded bg-white p-1.5">
                        <QRCodeSVG
                          value={`${window.location.origin}/view/3d/${encodeURIComponent(slug)}?ar=1`}
                          size={84}
                          bgColor="#FFFFFF"
                          fgColor="#0A0A0B"
                          level="M"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                          <QrCode className="h-3.5 w-3.5 text-zinc-400" />
                          Scan-to-AR Mobile Link
                        </div>
                        <p className="mt-1 text-[11px] text-zinc-400">
                          Visitors scan with their phone camera to preview true-scale AR in their room.
                        </p>
                        <a
                          href={`/view/3d/${encodeURIComponent(slug)}?ar=1`}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-zinc-200 hover:underline"
                        >
                          Open AR View
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
