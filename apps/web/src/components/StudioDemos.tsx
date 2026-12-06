import { useEffect, useId, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  Film,
  Heart,
  Layers,
  Monitor,
  Palette,
  Pause,
  Play,
  QrCode,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Real3DViewer } from './Real3DViewer';

export const AVATARS = {
  andrew: '/media/avatar-andrew.webp',
  elena: '/media/avatar-elena.webp',
  rohan: '/media/avatar-rohan.webp',
  clara: '/media/avatar-clara.webp',
  justinVideo: '/media/video-alex.webp',
  lenaVideo: '/media/video-lena.webp',
};

export function StarsRow({ count = 5 }: { count?: number }) {
  return (
    <div className="flex items-center gap-0.5 text-amber-400">
      {Array.from({ length: count }).map((_, i) => (
        <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
      ))}
    </div>
  );
}

export function AudioEqualizer({
  playing = true,
  colorClass = 'bg-white',
}: {
  playing?: boolean;
  colorClass?: string;
}) {
  return (
    <div className="flex h-3.5 items-end gap-0.5" aria-hidden="true">
      {[0, 150, 300, 100, 250].map((delay, i) => (
        <span
          key={i}
          className={`w-0.5 rounded-full ${colorClass} ${playing ? 'eq-bar' : 'opacity-60'}`}
          style={{
            height: playing ? '100%' : `${40 + (i % 3) * 20}%`,
            animationDelay: `${delay}ms`,
          }}
        />
      ))}
    </div>
  );
}

export function MiniQrPattern({
  value = 'https://luvioiq.com/view/3d/studio-headphones?ar=1',
  size = 58,
  className = '',
}: {
  value?: string;
  size?: number;
  className?: string;
}) {
  return (
    <div className={`inline-flex rounded-lg bg-white p-1.5 shadow-sm ring-1 ring-zinc-200 ${className}`}>
      <QRCodeSVG value={value} size={size} level="M" />
    </div>
  );
}

export function Product3DRender({
  color,
  angle = 0,
  className = 'h-48 w-52',
}: {
  color: string;
  angle?: number;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const bandGradId = `band-${uid}`;
  const cupGradId = `cup-${uid}`;
  const cushionGradId = `cushion-${uid}`;

  return (
    <div
      className="transition-transform duration-300 ease-out"
      style={{
        transform: `perspective(880px) rotateY(${angle}deg)`,
      }}
    >
      <svg
        viewBox="0 0 240 210"
        className={`${className} drop-shadow-[0_18px_28px_rgba(15,23,42,0.22)]`}
        aria-label="Interactive 3D wireless headphones preview"
      >
        <defs>
          <linearGradient id={bandGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={color} stopOpacity="0.95" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.3" />
            <stop offset="100%" stopColor={color} stopOpacity="1" />
          </linearGradient>
          <radialGradient id={cupGradId} cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.44" />
            <stop offset="45%" stopColor={color} stopOpacity="0.96" />
            <stop offset="100%" stopColor="#09090B" stopOpacity="0.58" />
          </radialGradient>
          <linearGradient id={cushionGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#27272A" />
            <stop offset="50%" stopColor="#3F3F46" />
            <stop offset="100%" stopColor="#18181B" />
          </linearGradient>
        </defs>

        <ellipse cx="120" cy="186" rx="74" ry="11" fill="rgba(15,23,42,0.16)" />
        <ellipse cx="120" cy="185" rx="46" ry="5" fill={color} fillOpacity="0.18" />

        <path
          d="M52 104 C52 34, 188 34, 188 104"
          fill="none"
          stroke={color}
          strokeWidth="17"
          strokeLinecap="round"
        />
        <path
          d="M52 104 C52 34, 188 34, 188 104"
          fill="none"
          stroke={`url(#${bandGradId})`}
          strokeWidth="13"
          strokeLinecap="round"
        />
        <path
          d="M72 78 C92 50, 148 50, 168 78"
          fill="none"
          stroke="#18181B"
          strokeOpacity="0.45"
          strokeWidth="7"
          strokeLinecap="round"
        />

        <rect x="45" y="96" width="8" height="22" rx="3" fill="#CBD5E1" />
        <rect x="187" y="96" width="8" height="22" rx="3" fill="#CBD5E1" />
        <rect x="46" y="100" width="6" height="5" rx="1.5" fill="#94A3B8" />
        <rect x="188" y="100" width="6" height="5" rx="1.5" fill="#94A3B8" />

        <rect x="52" y="108" width="16" height="54" rx="8" fill={`url(#${cushionGradId})`} />
        <rect x="28" y="104" width="28" height="62" rx="14" fill={color} />
        <rect x="28" y="104" width="28" height="62" rx="14" fill={`url(#${cupGradId})`} />
        <rect
          x="33"
          y="112"
          width="16"
          height="46"
          rx="8"
          fill="none"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.5"
        />

        <rect x="172" y="108" width="16" height="54" rx="8" fill={`url(#${cushionGradId})`} />
        <rect x="184" y="104" width="28" height="62" rx="14" fill={color} />
        <rect x="184" y="104" width="28" height="62" rx="14" fill={`url(#${cupGradId})`} />
        <rect
          x="191"
          y="112"
          width="16"
          height="46"
          rx="8"
          fill="none"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.5"
        />

        <circle cx="41" cy="154" r="2" fill="#34D399" />
      </svg>
    </div>
  );
}

const TOUR_DEMO_STEPS = [
  {
    id: 1,
    x: 24,
    y: 42,
    zoom: 1.18,
    shortLabel: 'Spotlight Buyer Metrics',
    title: 'Spotlight Key Buyer Metrics',
    desc: 'Draw visitor attention directly to product results with smooth guided zoom.',
    cta: 'Next Step',
  },
  {
    id: 2,
    x: 68,
    y: 44,
    zoom: 1.24,
    shortLabel: 'Blur Sensitive Details',
    title: 'One-Click Privacy Redaction',
    desc: 'Blur sensitive buyer emails and private account numbers before sharing publicly.',
    cta: 'View Call to Action',
  },
  {
    id: 3,
    x: 52,
    y: 74,
    zoom: 1.15,
    shortLabel: 'Conversion CTA + GIF',
    title: 'Interactive Call to Action',
    desc: 'Turn product walkthroughs into demo bookings or share a looping GIF in launch emails.',
    cta: 'Restart Tour',
  },
];

export function InteractiveTourDemo({ compact = false }: { compact?: boolean }) {
  const [stepIdx, setStepIdx] = useState(0);
  const [frameMode, setFrameMode] = useState<'browser' | 'checklist'>('browser');
  const [privacyBlur, setPrivacyBlur] = useState(true);
  const [autoPlay, setAutoPlay] = useState(false);

  useEffect(() => {
    if (!autoPlay) return;
    const timer = window.setInterval(() => {
      setStepIdx((i) => (i + 1) % TOUR_DEMO_STEPS.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [autoPlay]);

  const step = TOUR_DEMO_STEPS[stepIdx];
  const panX = (50 - step.x) * 0.28;
  const panY = (50 - step.y) * 0.24;

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white text-zinc-900 shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/90" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/90" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/90" />
          </div>
          <span className="ml-1 rounded-md border border-zinc-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-zinc-500">
            lumina.shop/campaign-hub
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPrivacyBlur((b) => !b)}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold transition ${
              privacyBlur
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-zinc-200 bg-white text-zinc-600'
            }`}
          >
            {privacyBlur ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
            {privacyBlur ? 'Privacy On' : 'Show Email'}
          </button>

          <div className="hidden rounded-md border border-zinc-200 bg-white p-0.5 text-[10px] sm:inline-flex">
            <button
              type="button"
              onClick={() => setFrameMode('browser')}
              className={`rounded px-2 py-0.5 font-medium transition ${
                frameMode === 'browser' ? 'bg-zinc-900 text-white' : 'text-zinc-600'
              }`}
            >
              Browser
            </button>
            <button
              type="button"
              onClick={() => setFrameMode('checklist')}
              className={`rounded px-2 py-0.5 font-medium transition ${
                frameMode === 'checklist' ? 'bg-zinc-900 text-white' : 'text-zinc-600'
              }`}
            >
              Checklist
            </button>
          </div>

          <button
            type="button"
            onClick={() => setAutoPlay((a) => !a)}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${
              autoPlay
                ? 'bg-[#5B5FEF] text-white'
                : 'border border-indigo-200 bg-indigo-50 text-[#5B5FEF] hover:bg-indigo-100'
            }`}
          >
            {autoPlay ? <Pause className="h-2.5 w-2.5" /> : <Play className="h-2.5 w-2.5" />}
            {autoPlay ? 'Playing' : 'Auto Tour'}
          </button>
        </div>
      </div>

      <div className="h-1 w-full bg-zinc-100">
        <div
          className="h-full bg-[#5B5FEF] transition-all duration-500 ease-out"
          style={{ width: `${((stepIdx + 1) / TOUR_DEMO_STEPS.length) * 100}%` }}
        />
      </div>

      <div className={`relative bg-slate-100 pb-2 sm:overflow-hidden sm:pb-0 ${compact ? 'sm:h-64' : 'sm:h-96'}`}>
        <div
          className={`relative w-full transition-transform duration-500 ease-out ${compact ? 'h-56 sm:h-full' : 'h-64 sm:h-full'}`}
          style={{
            transform: `scale(${step.zoom}) translate(${panX}%, ${panY}%)`,
            transformOrigin: 'center center',
          }}
        >
          <div className="mx-auto mt-2.5 h-[90%] w-[94%] rounded-xl border border-zinc-200 bg-white p-2.5 shadow-sm sm:mt-3.5 sm:h-[88%] sm:w-[92%] sm:p-3.5">
            <div className="flex items-center justify-between gap-2 border-b border-zinc-100 pb-2 sm:pb-2.5">
              <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                <img src="/luvio-mark.webp" alt="" className="h-4 w-4 shrink-0 object-contain" />
                <span className="truncate text-[11px] font-bold text-zinc-900 sm:text-xs">
                  Lumina Storefront Campaigns
                </span>
              </div>
              <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-semibold text-emerald-700 sm:text-[10px]">
                Live Store View
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-3 gap-1.5 sm:mt-3 sm:gap-2.5">
              <div
                className={`min-w-0 rounded-lg border p-2 transition sm:p-2.5 ${
                  stepIdx === 0 ? 'border-[#5B5FEF]/50 bg-indigo-50/40' : 'border-zinc-100 bg-zinc-50'
                }`}
              >
                <div className="truncate text-[9px] text-zinc-500 sm:text-[10px]">Demo Requests</div>
                <div className="mt-0.5 text-xs font-bold text-zinc-900 sm:text-sm">1,284</div>
                <div className="mt-1.5 flex h-4 items-end gap-0.5 sm:h-5 sm:gap-1">
                  {[42, 58, 52, 74, 88].map((v, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded-sm bg-[#5B5FEF]/80"
                      style={{ height: `${v}%` }}
                    />
                  ))}
                </div>
              </div>

              <div
                className={`relative min-w-0 overflow-hidden rounded-lg border p-2 transition sm:p-2.5 ${
                  stepIdx === 1
                    ? 'border-[#5B5FEF] bg-amber-50/40 ring-2 ring-[#5B5FEF]/20'
                    : 'border-zinc-100 bg-zinc-50'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[9px] text-zinc-500 sm:text-[10px]">
                  <span className="truncate">VIP Customer</span>
                  <EyeOff className="h-3 w-3 shrink-0 text-[#5B5FEF]" />
                </div>
                <div
                  className={`mt-1.5 truncate rounded bg-zinc-200/70 px-1.5 py-1 text-[9px] font-semibold text-zinc-800 transition sm:text-[10px] ${
                    privacyBlur ? 'select-none blur-[4px]' : ''
                  }`}
                >
                  claire.b@buyer.com
                </div>
                <div className="mt-1.5 inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[8px] font-semibold text-emerald-700 sm:text-[9px]">
                  <ShieldCheck className="h-2.5 w-2.5 shrink-0" />
                  <span className="truncate">{privacyBlur ? 'Hidden Safely' : 'Visible'}</span>
                </div>
              </div>

              <div className="min-w-0 rounded-lg border border-zinc-100 bg-zinc-50 p-2 sm:p-2.5">
                <div className="truncate text-[9px] text-zinc-500 sm:text-[10px]">Buyer Conversion</div>
                <div className="mt-0.5 text-xs font-bold text-emerald-600 sm:text-sm">+38.4%</div>
                <div className="mt-1 truncate text-[9px] text-zinc-500 sm:text-[10px]">Spring Launch</div>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-12 gap-2.5">
              <div className="col-span-7 flex h-24 items-end gap-1.5 rounded-lg border border-zinc-100 bg-zinc-50 p-3">
                {[38, 62, 51, 78, 64, 92, 84, 96].map((h, i) => (
                  <div
                    key={i}
                    className={`flex-1 rounded-t transition-all ${
                      i >= 5 ? 'bg-[#5B5FEF]' : 'bg-[#5B5FEF]/40'
                    }`}
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
              <div className="col-span-5 flex flex-col justify-between rounded-lg border border-zinc-100 bg-indigo-50/40 p-2.5">
                <div className="text-[10px] font-semibold text-[#5B5FEF]">
                  {frameMode === 'checklist' ? 'Tour Progress' : 'Website Ready'}
                </div>
                <div className="space-y-1">
                  {TOUR_DEMO_STEPS.map((st, idx) => (
                    <div
                      key={st.id}
                      className={`flex items-center gap-1.5 text-[9px] ${
                        idx <= stepIdx ? 'font-semibold text-zinc-800' : 'text-zinc-400'
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          idx === stepIdx
                            ? 'bg-[#5B5FEF]'
                            : idx < stepIdx
                              ? 'bg-emerald-500'
                              : 'bg-zinc-300'
                        }`}
                      />
                      <span className="truncate">{st.shortLabel}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {TOUR_DEMO_STEPS.map((pt, idx) => (
            <button
              key={pt.id}
              type="button"
              onClick={() => {
                setAutoPlay(false);
                setStepIdx(idx);
              }}
              style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
              aria-label={`Jump to tour step ${idx + 1}`}
              className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-xs font-bold text-white shadow-lg transition ${
                stepIdx === idx ? 'pin-pulse scale-110 bg-[#5B5FEF]' : 'bg-zinc-900/90 hover:bg-[#5B5FEF]'
              }`}
            >
              {idx + 1}
            </button>
          ))}
        </div>

        <div className="animate-panel-enter relative z-10 mx-2.5 mt-2 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-zinc-200 bg-white/95 p-3 shadow-lg backdrop-blur sm:absolute sm:bottom-3 sm:left-3 sm:right-3 sm:mx-0 sm:mt-0 sm:shadow-xl">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#5B5FEF]">
                Step {stepIdx + 1} of {TOUR_DEMO_STEPS.length}
              </span>
              <span className="text-[10px] font-medium text-zinc-400">Guided Walkthrough</span>
            </div>
            <div className="mt-0.5 text-xs font-bold text-zinc-900">{step.title}</div>
            <p className="mt-0.5 text-[11px] text-zinc-600">{step.desc}</p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setAutoPlay(false);
                setStepIdx((i) => (i - 1 + TOUR_DEMO_STEPS.length) % TOUR_DEMO_STEPS.length);
              }}
              className="rounded-lg border border-zinc-200 bg-zinc-50 p-1.5 text-zinc-600 hover:bg-zinc-100"
              aria-label="Previous tour step"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setAutoPlay(false);
                setStepIdx((i) => (i + 1) % TOUR_DEMO_STEPS.length);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-[#5B5FEF] px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm hover:bg-[#4F46E5]"
            >
              {step.cta}
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TestimonialsWallDemo() {
  const [layout, setLayout] = useState<'bento' | 'video' | 'fomo'>('bento');
  const [filter, setFilter] = useState<'all' | 'video' | 'written'>('all');
  const [playingVideo, setPlayingVideo] = useState(false);
  const [favorited, setFavorited] = useState<Record<string, boolean>>({ jordan: true });

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white text-zinc-900 shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
          <span className="text-xs font-semibold text-zinc-800">lumina.shop/reviews</span>
        </div>
        <div className="inline-flex rounded-md border border-zinc-200 bg-white p-0.5 text-[11px]">
          {(
            [
              { id: 'bento', label: 'Bento Grid' },
              { id: 'video', label: 'Video Wall' },
              { id: 'fomo', label: 'FOMO Toast' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLayout(item.id)}
              className={`rounded px-2.5 py-1 font-medium transition ${
                layout === item.id ? 'bg-[#5B5FEF] text-white' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 bg-white px-4 py-2 text-[11px]">
        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All Reviews' },
              { id: 'video', label: 'Video Stories' },
              { id: 'written', label: 'Written Quotes' },
            ] as const
          ).map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilter(chip.id)}
              className={`rounded-full px-2.5 py-0.5 font-medium transition ${
                filter === chip.id
                  ? 'bg-zinc-900 text-white'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
        <span className="text-[10px] font-medium text-zinc-500">Styled With Brand Kit</span>
      </div>

      <div className="relative bg-[#FFFDF7] p-4">
        {layout === 'video' ? (
          <div className="animate-panel-enter grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              {
                img: AVATARS.lenaVideo,
                name: 'Lena Vogel',
                role: 'Product Lead · Nimbus',
                quote: '“Our customers recorded crisp clips from their phones in under 30 seconds.”',
                duration: '0:54',
              },
              {
                img: AVATARS.justinVideo,
                name: 'Alex Rivera',
                role: 'Founder · Lumina',
                quote: '“Reviews blended into our pricing and checkout pages on the first try.”',
                duration: '1:24',
              },
            ].map((v, idx) => (
              <div
                key={v.name}
                className="group relative overflow-hidden rounded-2xl border border-zinc-200/90 bg-zinc-950 text-white shadow-xl ring-1 ring-inset ring-white/15"
              >
                <div className="relative h-52 overflow-hidden sm:h-48">
                  <img
                    src={v.img}
                    alt={v.name}
                    className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/20 to-black/25" />
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-white/15 to-transparent" />
                  <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/55 px-2 py-0.5 text-[9px] font-semibold text-white backdrop-blur-md">
                    <ShieldCheck className="h-2.5 w-2.5 text-emerald-400" />
                    Verified Clip
                  </span>
                  <span className="absolute right-2.5 top-2.5 rounded-full border border-white/15 bg-black/60 px-2 py-0.5 text-[10px] font-semibold tabular-nums backdrop-blur-md">
                    {v.duration}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPlayingVideo((p) => !p)}
                    aria-label={`Play customer video from ${v.name}`}
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-[#5B5FEF] shadow-2xl ring-4 ring-white/25 backdrop-blur-md transition duration-300 hover:scale-110"
                  >
                    {playingVideo && idx === 0 ? (
                      <Pause className="h-4 w-4 fill-current" />
                    ) : (
                      <Play className="ml-0.5 h-4 w-4 fill-current" />
                    )}
                  </button>
                </div>
                <div className="border-t border-white/15 bg-gradient-to-r from-[#5B5FEF] via-[#6366F1] to-indigo-500 px-3.5 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-bold">{v.name}</span>
                    <StarsRow />
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-indigo-50/95">{v.quote}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="animate-panel-enter grid grid-cols-1 gap-3 sm:grid-cols-2">
            {filter !== 'video' && (
              <div className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-3.5 shadow-sm">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={AVATARS.elena}
                        alt="Jordan Taylor"
                        className="h-8 w-8 rounded-full object-cover"
                      />
                      <div>
                        <div className="text-xs font-semibold text-zinc-900">Jordan Taylor</div>
                        <div className="text-[10px] text-zinc-500">Growth Marketing · Verified</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFavorited((f) => ({ ...f, jordan: !f.jordan }))}
                      aria-label="Favorite review"
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                        favorited.jordan
                          ? 'bg-rose-50 text-rose-600'
                          : 'bg-zinc-100 text-zinc-500 hover:text-zinc-800'
                      }`}
                    >
                      <Heart className={`h-3 w-3 ${favorited.jordan ? 'fill-rose-500' : ''}`} />
                      {favorited.jordan ? 'Featured' : 'Save'}
                    </button>
                  </div>
                  <div className="mt-2">
                    <StarsRow />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-700">
                    <mark className="rounded bg-yellow-200 px-1 font-medium text-zinc-950">
                      Customer quotes publish straight to our pricing page with zero reformatting.
                    </mark>{' '}
                    Adapts cleanly across every mobile product card.
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-2 text-[10px] text-zinc-400">
                  <span>nimbusapp.com</span>
                  <span className="font-semibold text-emerald-600">5.0 ★ Live</span>
                </div>
              </div>
            )}

            {filter !== 'written' && (
              <div className="group relative overflow-hidden rounded-2xl border border-zinc-200/90 bg-zinc-950 text-white shadow-xl ring-1 ring-inset ring-white/15">
                <img
                  src={AVATARS.lenaVideo}
                  alt="Lena Vogel video review"
                  className="h-52 w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105 sm:h-48"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-zinc-950/95 via-zinc-950/25 to-black/25" />
                <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-white/15 to-transparent" />
                <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/55 px-2 py-0.5 text-[9px] font-semibold text-white backdrop-blur-md">
                  <ShieldCheck className="h-2.5 w-2.5 text-emerald-400" />
                  Verified HD
                </span>
                <span className="absolute right-2.5 top-2.5 rounded-full border border-white/15 bg-black/60 px-2 py-0.5 text-[10px] font-semibold tabular-nums backdrop-blur-md">
                  1:24
                </span>
                <button
                  type="button"
                  onClick={() => setPlayingVideo((p) => !p)}
                  aria-label="Play video story"
                  className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-[#5B5FEF] shadow-2xl ring-4 ring-white/25 backdrop-blur-md transition duration-300 hover:scale-110"
                >
                  {playingVideo ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="ml-0.5 h-4 w-4 fill-current" />
                  )}
                </button>
                <div className="absolute inset-x-0 bottom-0 p-3.5">
                  {playingVideo && (
                    <div className="mb-2 flex items-center gap-2 rounded-lg border border-white/15 bg-black/65 px-2.5 py-1 backdrop-blur-md">
                      <AudioEqualizer playing colorClass="bg-indigo-400" />
                      <span className="text-[10px] font-medium text-indigo-100">
                        “Easy 30s webcam review!”
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold">Lena Vogel</div>
                      <div className="truncate text-[10px] text-zinc-300">Product Lead · Storefront</div>
                    </div>
                    <StarsRow />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {layout === 'fomo' && (
          <div className="animate-panel-enter mt-3 flex items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-white p-3 shadow-lg">
            <div className="flex items-center gap-2.5">
              <img
                src={AVATARS.rohan}
                alt="Rohan Mehta"
                className="h-9 w-9 rounded-full object-cover"
              />
              <div>
                <div className="text-[11px] font-semibold text-zinc-900">
                  Rohan Mehta · GlowSkin Store
                </div>
                <p className="text-[11px] text-zinc-600">
                  “Zero layout clashes when added to our checkout page.”
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
              Verified 5★
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

const SOCIAL_SLIDES = [
  {
    pill: 'Case Results',
    metric: '+38%',
    title: 'Higher buyer trust when customer proof sits beside pricing.',
    footer: '01 / 03',
  },
  {
    pill: 'Spreadsheet Ready',
    metric: '12 Posts',
    title: 'Turn one customer list into sized social carousels in seconds.',
    footer: '02 / 03',
  },
  {
    pill: 'Brand Kit Synced',
    metric: 'Readable',
    title: 'Headlines, swatches & badges adjust automatically for contrast.',
    footer: '03 / 03',
  },
];

const SOCIAL_ACCENTS = ['#5B5FEF', '#0EA5E9', '#10B981', '#EA580C'];

export function SocialCarouselDemo() {
  const [variant, setVariant] = useState<'metric' | 'clean'>('metric');
  const [slideIdx, setSlideIdx] = useState(0);
  const [aspect, setAspect] = useState<'portrait' | 'square'>('portrait');
  const [accentHex, setAccentHex] = useState(SOCIAL_ACCENTS[0]);
  const slide = SOCIAL_SLIDES[slideIdx];

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white text-zinc-900 shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-zinc-800">Social Carousel Designer</span>
          <div className="flex items-center gap-1">
            {SOCIAL_ACCENTS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setAccentHex(hex)}
                aria-label={`Set slide accent ${hex}`}
                className={`h-3.5 w-3.5 rounded-full border transition ${
                  accentHex === hex ? 'scale-110 border-zinc-900' : 'border-zinc-300'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex rounded-md border border-zinc-200 bg-white p-0.5 text-[10px]">
            <button
              type="button"
              onClick={() => setAspect('portrait')}
              className={`rounded px-2 py-0.5 font-medium ${
                aspect === 'portrait' ? 'bg-zinc-900 text-white' : 'text-zinc-600'
              }`}
            >
              1080×1350
            </button>
            <button
              type="button"
              onClick={() => setAspect('square')}
              className={`rounded px-2 py-0.5 font-medium ${
                aspect === 'square' ? 'bg-zinc-900 text-white' : 'text-zinc-600'
              }`}
            >
              1080×1080
            </button>
          </div>
          <div className="inline-flex rounded-md border border-zinc-200 bg-white p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setVariant('metric')}
              className={`rounded px-2.5 py-0.5 font-medium transition ${
                variant === 'metric' ? 'bg-[#5B5FEF] text-white' : 'text-zinc-600'
              }`}
            >
              Metric Slide
            </button>
            <button
              type="button"
              onClick={() => setVariant('clean')}
              className={`rounded px-2.5 py-0.5 font-medium transition ${
                variant === 'clean' ? 'bg-[#5B5FEF] text-white' : 'text-zinc-600'
              }`}
            >
              Editorial
            </button>
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-b from-slate-100 to-slate-200/70 p-4 sm:p-5">
        <div
          key={`${slideIdx}-${variant}-${aspect}`}
          className={`animate-panel-enter mx-auto flex w-full flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xl shadow-indigo-500/10 ring-1 ring-inset ring-white transition-all ${
            aspect === 'portrait' ? 'max-w-[300px] min-h-[268px]' : 'max-w-[340px] min-h-[214px]'
          }`}
        >
          <div>
            <div className="flex items-center justify-between">
              <span
                className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white"
                style={{ backgroundColor: accentHex }}
              >
                {slide.pill}
              </span>
              <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                Readable Contrast
              </span>
            </div>

            {variant === 'metric' && (
              <div
                className="mt-3 text-4xl font-extrabold tracking-tight transition-colors"
                style={{ color: accentHex }}
              >
                {slide.metric}
              </div>
            )}

            <h4
              className={`mt-2.5 text-base font-bold leading-snug text-zinc-900 ${
                variant === 'clean' ? 'font-editorial text-xl font-normal italic' : ''
              }`}
            >
              {slide.title}
            </h4>
            <p className="mt-2 text-xs leading-relaxed text-zinc-600">
              Download {aspect === 'portrait' ? '1080×1350' : '1080×1080'} PNG packs or LinkedIn
              PDFs ready for publishing.
            </p>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3 text-[11px] text-zinc-500">
            <span className="font-medium text-zinc-700">lumina.shop</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSlideIdx((i) => (i - 1 + SOCIAL_SLIDES.length) % SOCIAL_SLIDES.length)}
                className="rounded border border-zinc-200 p-0.5 text-zinc-600 hover:bg-zinc-50"
                aria-label="Previous carousel slide"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[42px] text-center font-semibold text-zinc-800">
                {slide.footer}
              </span>
              <button
                type="button"
                onClick={() => setSlideIdx((i) => (i + 1) % SOCIAL_SLIDES.length)}
                className="rounded border border-zinc-200 p-0.5 text-zinc-600 hover:bg-zinc-50"
                aria-label="Next carousel slide"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const SWATCH_COLORS = [
  { name: 'Indigo Matte', hex: '#5B5FEF', finish: 'Satin Alloy · In Stock' },
  { name: 'Obsidian', hex: '#18181B', finish: 'Anodized Slate · Limited' },
  { name: 'Emerald', hex: '#10B981', finish: 'Brushed Forest · In Stock' },
  { name: 'Amber Gold', hex: '#F59E0B', finish: 'Champagne Trim · In Stock' },
];

export function ThreeDShowcaseDemo() {
  const [selectedColor, setSelectedColor] = useState(SWATCH_COLORS[0]);
  const [activePin, setActivePin] = useState(0);
  const [orbitDeg, setOrbitDeg] = useState<number | undefined>(undefined);
  const [stageMode, setStageMode] = useState<'light' | 'dark'>('light');
  const [arView, setArView] = useState(false);

  const pins = [
    {
      label: 'Headband',
      detail: 'Anodized brushed alloy frame with stitched cushion',
      position: '0m 0.96m 0.04m',
      normal: '0m 1m 0m',
    },
    {
      label: 'Acoustic Cup',
      detail: '40mm studio drivers with metallic earcup ring',
      position: '-0.68m -0.18m 0.14m',
      normal: '-1m 0m 0.4m',
    },
    {
      label: 'Soft Cushion',
      detail: 'Acoustic seal memory-foam ear pads for all-day fit',
      position: '0.52m -0.18m 0.16m',
      normal: '1m 0m 0.4m',
    },
  ];

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white text-zinc-900 shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-zinc-800">Interactive 3D &amp; AR Studio</span>
          <span className="hidden rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 sm:inline">
            Drag to Spin 360°
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center rounded-md border border-zinc-200 bg-white p-0.5 text-[10px]">
            <button
              type="button"
              onClick={() => setStageMode('light')}
              className={`rounded px-2 py-0.5 font-medium transition ${
                stageMode === 'light' ? 'bg-zinc-900 text-white' : 'text-zinc-600'
              }`}
            >
              Light
            </button>
            <button
              type="button"
              onClick={() => setStageMode('dark')}
              className={`rounded px-2 py-0.5 font-medium transition ${
                stageMode === 'dark' ? 'bg-zinc-900 text-white' : 'text-zinc-600'
              }`}
            >
              Dark
            </button>
          </div>
          <div className="inline-flex items-center rounded-md border border-zinc-200 bg-white p-0.5 text-[10px]">
            <button
              type="button"
              onClick={() => {
                setArView(false);
                setOrbitDeg((d) => (d ?? 0) - 45);
              }}
              className="rounded px-1.5 py-0.5 text-zinc-600 hover:bg-zinc-100"
              aria-label="Rotate 3D product left"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => {
                setArView(false);
                setOrbitDeg(0);
              }}
              className="rounded px-1.5 py-0.5 font-medium text-zinc-600 hover:bg-zinc-100"
            >
              Front
            </button>
            <button
              type="button"
              onClick={() => {
                setArView(false);
                setOrbitDeg((d) => (d ?? 0) + 45);
              }}
              className="rounded px-1.5 py-0.5 text-zinc-600 hover:bg-zinc-100"
              aria-label="Rotate 3D product right"
            >
              <RotateCw className="h-3 w-3" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setArView((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${
              arView
                ? 'bg-[#5B5FEF] text-white'
                : 'bg-indigo-50 text-[#5B5FEF] hover:bg-indigo-100'
            }`}
          >
            <Smartphone className="h-3 w-3" />
            {arView ? 'Back to 3D' : 'Try in Room AR'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12">
        <div
          className={`relative flex h-72 flex-col items-center justify-center overflow-hidden transition-colors sm:col-span-7 ${
            stageMode === 'dark'
              ? 'bg-gradient-to-b from-zinc-900 via-zinc-950 to-black'
              : 'bg-gradient-to-b from-slate-100 via-slate-50 to-slate-200/70'
          }`}
        >
          <div
            className="pointer-events-none absolute h-48 w-48 rounded-full opacity-20 blur-2xl transition-colors duration-300"
            style={{ backgroundColor: selectedColor.hex }}
          />

          {arView ? (
            <div className="animate-panel-enter flex flex-wrap items-center justify-center gap-3 px-4 py-2">
              <div className="relative flex h-48 w-32 flex-col items-center justify-between rounded-2xl border-4 border-zinc-800 bg-zinc-950 p-2 text-white shadow-xl sm:h-52">
                <div className="h-1 w-8 rounded-full bg-zinc-700" />
                <div className="relative my-1.5 flex w-full flex-1 items-center justify-center overflow-hidden rounded-lg border border-dashed border-white/30 bg-zinc-900/80">
                  <Real3DViewer colorHex={selectedColor.hex} autoRotate className="h-24 w-24" />
                  <span className="absolute bottom-1 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[8px] font-semibold text-emerald-300">
                    Camera AR
                  </span>
                </div>
                <div className="text-[8px] text-zinc-400">iPhone &amp; Android</div>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white p-3 text-center shadow-sm">
                <MiniQrPattern size={64} className="mx-auto" />
                <div className="mt-1.5 text-[10px] font-bold text-zinc-800">Scan with Phone</div>
                <div className="text-[9px] text-zinc-500">{selectedColor.name}</div>
              </div>
            </div>
          ) : (
            <>
              <Real3DViewer
                colorHex={selectedColor.hex}
                orbitDeg={orbitDeg}
                autoRotate={orbitDeg === undefined}
                hotspots={pins}
                activeHotspot={activePin}
                onSelectHotspot={setActivePin}
                className="h-full w-full"
              />
              <span
                className={`pointer-events-none absolute bottom-2 left-1/2 max-w-[92%] -translate-x-1/2 truncate rounded-full border px-2.5 py-0.5 text-[10px] font-medium backdrop-blur-md ${
                  stageMode === 'dark'
                    ? 'border-white/15 bg-black/60 text-zinc-200'
                    : 'border-zinc-200/80 bg-white/85 text-zinc-700'
                }`}
              >
                Grab &amp; drag model to inspect full 3D · Scroll to zoom
              </span>
            </>
          )}
        </div>

        <div className="flex flex-col justify-between bg-white p-4 sm:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                {selectedColor.finish}
              </span>
            </div>
            <div className="mt-0.5 flex items-baseline justify-between">
              <span className="text-sm font-bold text-zinc-900">Studio Pro ANC</span>
              <span className="text-xs font-bold text-[#5B5FEF]">$299</span>
            </div>
            <div className="mt-2.5 flex items-center gap-2">
              {SWATCH_COLORS.map((swatch) => (
                <button
                  key={swatch.name}
                  type="button"
                  onClick={() => setSelectedColor(swatch)}
                  aria-label={`Select ${swatch.name}`}
                  className={`h-6 w-6 rounded-full border-2 transition ${
                    selectedColor.hex === swatch.hex
                      ? 'scale-110 border-[#5B5FEF] ring-2 ring-indigo-500/30'
                      : 'border-zinc-200 hover:scale-105'
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                />
              ))}
            </div>

            <div className="mt-3 rounded-lg border border-zinc-200 bg-zinc-50 p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-[#5B5FEF]">
                  3D Pin · {pins[activePin].label}
                </span>
                <div className="flex gap-1">
                  {pins.map((p, idx) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setActivePin(idx)}
                      className={`h-4 w-4 rounded-full text-[9px] font-bold ${
                        activePin === idx
                          ? 'bg-[#5B5FEF] text-white'
                          : 'bg-zinc-200 text-zinc-600 hover:bg-zinc-300'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-1 text-[11px] leading-snug text-zinc-700">
                {pins[activePin].detail}
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-2.5 text-[11px] text-zinc-500">
            <span className="inline-flex items-center gap-1 font-medium text-zinc-700">
              <QrCode className="h-3.5 w-3.5 text-[#5B5FEF]" />
              WebGL 3D + AR Ready
            </span>
            <Check className="h-3.5 w-3.5 text-emerald-500" />
          </div>
        </div>
      </div>
    </div>
  );
}

const REEL_SEGMENTS = [
  { time: '0:00', tag: 'HOOK', caption: '“Replaced five separate marketing tools in one afternoon.”' },
  { time: '0:08', tag: 'PROOF', caption: '“Customer clips match our store design automatically.”' },
  { time: '0:20', tag: 'OFFER', caption: '“Launch 9:16 social reels ready for Instagram & TikTok.”' },
];

export function VideoReelDemo() {
  const [playing, setPlaying] = useState(true);
  const [captionStyle, setCaptionStyle] = useState<'bold' | 'minimal'>('bold');
  const [segIdx, setSegIdx] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => {
      setSegIdx((prev) => (prev + 1) % REEL_SEGMENTS.length);
    }, 2600);
    return () => window.clearInterval(t);
  }, [playing]);

  const currentSeg = REEL_SEGMENTS[segIdx];

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white text-zinc-900 shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50 px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800">
          <Film className="h-3.5 w-3.5 text-[#5B5FEF]" />
          9:16 Video Reel Export
        </span>
        <div className="inline-flex rounded-md border border-zinc-200 bg-white p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setCaptionStyle('bold')}
            className={`rounded px-2 py-0.5 font-medium ${
              captionStyle === 'bold' ? 'bg-[#5B5FEF] text-white' : 'text-zinc-600'
            }`}
          >
            Bold Center
          </button>
          <button
            type="button"
            onClick={() => setCaptionStyle('minimal')}
            className={`rounded px-2 py-0.5 font-medium ${
              captionStyle === 'minimal' ? 'bg-[#5B5FEF] text-white' : 'text-zinc-600'
            }`}
          >
            Minimal Bar
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 items-center gap-5 bg-gradient-to-br from-slate-100 to-indigo-50/50 p-4 sm:grid-cols-12 sm:p-5">
        <div className="relative flex justify-center sm:col-span-6">
          <div className="pointer-events-none absolute inset-4 rounded-full bg-indigo-500/20 blur-2xl" />
          <div className="relative aspect-[9/16] w-full max-w-[208px] overflow-hidden rounded-[24px] border-4 border-zinc-900 bg-zinc-950 shadow-2xl ring-1 ring-white/20 sm:h-72 sm:w-48 sm:max-w-none">
            <img
              src={AVATARS.justinVideo}
              alt="Video reel presenter"
              className="h-full w-full object-cover opacity-90"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/40" />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-white/15 to-transparent" />

            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label="Toggle reel playback"
              className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-white/95 text-zinc-900 shadow-lg backdrop-blur transition hover:scale-105"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="ml-0.5 h-3.5 w-3.5" />}
            </button>

            <span className="absolute left-2.5 top-3 rounded-full border border-white/15 bg-black/60 px-2 py-0.5 text-[9px] font-semibold text-white backdrop-blur-md">
              {currentSeg.tag}
            </span>

            <div
              className={`absolute inset-x-3 text-center transition-all ${
                captionStyle === 'bold' ? 'top-1/2 -translate-y-1/2' : 'bottom-4'
              }`}
            >
              <div
                className={`inline-block rounded-md px-2.5 py-1.5 text-xs font-bold leading-tight text-white shadow ${
                  captionStyle === 'bold' ? 'bg-black/70 backdrop-blur-sm' : 'bg-zinc-950/95 text-[11px]'
                }`}
              >
                {currentSeg.caption}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-2 sm:col-span-6">
          <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-600">
            <span>Timed Reel Scenes</span>
            <span className="text-[#5B5FEF]">1080×1920 Video</span>
          </div>
          {REEL_SEGMENTS.map((seg, idx) => (
            <button
              key={seg.tag}
              type="button"
              onClick={() => setSegIdx(idx)}
              className={`w-full rounded-lg border p-2.5 text-left transition ${
                segIdx === idx
                  ? 'border-[#5B5FEF] bg-white shadow-sm ring-2 ring-indigo-500/15'
                  : 'border-zinc-200 bg-white/70 hover:bg-white'
              }`}
            >
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-medium text-zinc-500">{seg.time}</span>
                <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-bold text-[#5B5FEF]">
                  {seg.tag}
                </span>
              </div>
              <div className="mt-1 text-[11px] font-medium text-zinc-800">{seg.caption}</div>
            </button>
          ))}
          <div className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2">
            <AudioEqualizer playing={playing} colorClass="bg-[#5B5FEF]" />
            <span className="text-[10px] font-semibold text-zinc-500">Voice &amp; Captions Synced</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const BRAND_PRESETS = [
  {
    name: 'lumina.shop',
    primary: '#5B5FEF',
    secondary: '#10B981',
    bg: '#FFFFFF',
    heading: 'Plus Jakarta Sans',
  },
  {
    name: 'glowskin.store',
    primary: '#EA580C',
    secondary: '#0EA5E9',
    bg: '#FFFDF7',
    heading: 'Instrument Serif',
  },
  {
    name: 'nimbusapp.com',
    primary: '#0F172A',
    secondary: '#10B981',
    bg: '#F8FAFC',
    heading: 'Inter',
  },
];

export function BrandKitEngineDemo() {
  const [presetIdx, setPresetIdx] = useState(0);
  const preset = BRAND_PRESETS[presetIdx];

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white text-zinc-900 shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50 px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800">
          <Palette className="h-3.5 w-3.5 text-[#5B5FEF]" />
          Website Brand Importer
        </span>
        <div className="flex flex-wrap gap-1">
          {BRAND_PRESETS.map((p, idx) => (
            <button
              key={p.name}
              type="button"
              onClick={() => setPresetIdx(idx)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                presetIdx === idx
                  ? 'bg-[#5B5FEF] text-white'
                  : 'border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-2.5">
          {[
            { label: 'Brand Primary', hex: preset.primary },
            { label: 'Accent Color', hex: preset.secondary },
            { label: 'Page Surface', hex: preset.bg },
          ].map((item) => (
            <div key={item.label} className="rounded-lg border border-zinc-200 bg-zinc-50 p-2.5">
              <div
                className="h-7 w-full rounded border border-zinc-200 transition-colors duration-300"
                style={{ backgroundColor: item.hex }}
              />
              <div className="mt-1.5 text-[10px] font-medium text-zinc-500">{item.label}</div>
              <div className="text-[11px] font-semibold text-zinc-900">{item.hex}</div>
            </div>
          ))}
        </div>

        <div
          className="rounded-xl border border-zinc-200 p-4 transition-colors duration-300"
          style={{ backgroundColor: preset.bg }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              Font: {preset.heading}
            </span>
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-white transition-colors duration-300"
              style={{ backgroundColor: preset.secondary }}
            >
              <Sparkles className="h-2.5 w-2.5" />
              Readable Contrast
            </span>
          </div>
          <div className="mt-2 text-sm font-bold text-zinc-900">
            All 5 studios inherit your brand colors and typography automatically.
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 text-[11px] sm:grid-cols-3 sm:text-[10px]">
            <div className="flex items-center gap-1.5 rounded-lg border border-zinc-200/80 bg-white/90 px-2 py-1.5">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: preset.primary }} />
              <span className="truncate font-semibold text-zinc-700">Review Grid</span>
            </div>
            <div className="flex items-center gap-1.5 rounded-lg border border-zinc-200/80 bg-white/90 px-2 py-1.5">
              <span
                className="flex h-3.5 w-3.5 items-center justify-center rounded-full text-[8px] font-bold text-white"
                style={{ backgroundColor: preset.primary }}
              >
                1
              </span>
              <span className="truncate font-semibold text-zinc-700">Tour Pin</span>
            </div>
            <div className="flex items-center gap-1.5 rounded-lg border border-zinc-200/80 bg-white/90 px-2 py-1.5">
              <Layers className="h-3 w-3" style={{ color: preset.primary }} />
              <span className="truncate font-semibold text-zinc-700">Ad Pack</span>
            </div>
          </div>

          <button
            type="button"
            className="mt-3 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white transition-colors duration-300"
            style={{ backgroundColor: preset.primary }}
          >
            Preview Branded Button
          </button>
        </div>
      </div>
    </div>
  );
}

export function EmbedSandboxDemo() {
  const [embedType, setEmbedType] = useState<'testimonials' | 'tour' | '3d'>('testimonials');
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [hostTheme, setHostTheme] = useState<'light' | 'dark'>('light');
  const [copied, setCopied] = useState(false);

  const embedCode = `<script src="https://cdn.luvioiq.com/luvioiq-embed.js" data-type="${embedType}" data-id="lumina-${embedType}" async></script>`;

  const handleCopy = () => {
    void navigator.clipboard?.writeText(embedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white text-zinc-900 shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50 px-4 py-2.5">
        <div className="flex gap-1 text-[11px]">
          {(
            [
              { id: 'testimonials', label: 'Reviews' },
              { id: 'tour', label: 'Product Tour' },
              { id: '3d', label: '3D Viewer' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setEmbedType(item.id)}
              className={`rounded px-2.5 py-1 font-medium transition ${
                embedType === item.id
                  ? 'bg-[#5B5FEF] text-white'
                  : 'border border-zinc-200 bg-white text-zinc-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setHostTheme((h) => (h === 'light' ? 'dark' : 'light'))}
            className="rounded-md border border-zinc-200 bg-white px-2 py-1 text-[10px] font-semibold text-zinc-600 hover:bg-zinc-100"
          >
            Site: {hostTheme === 'light' ? 'Light' : 'Dark'}
          </button>
          <div className="flex items-center gap-1 rounded-md border border-zinc-200 bg-white p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 ${
                viewport === 'desktop' ? 'bg-zinc-900 text-white' : 'text-zinc-600'
              }`}
            >
              <Monitor className="h-3 w-3" /> Desktop
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 ${
                viewport === 'mobile' ? 'bg-zinc-900 text-white' : 'text-zinc-600'
              }`}
            >
              <Smartphone className="h-3 w-3" /> Mobile
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-3 p-4">
        <div className="flex items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-[11px]">
          <span className="truncate font-medium text-zinc-600">
            Ready-to-paste website code for Shopify, Webflow &amp; WordPress
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#5B5FEF] px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-[#4F46E5]"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {copied ? 'Code Copied' : 'Copy Code'}
          </button>
        </div>

        <div
          className={`flex justify-center rounded-lg border p-3 transition-colors duration-300 sm:p-4 ${
            hostTheme === 'dark' ? 'border-zinc-800 bg-zinc-950' : 'border-zinc-200 bg-slate-100'
          }`}
        >
          <div
            className="w-full rounded-xl border border-zinc-200 bg-white p-3.5 shadow-md transition-all duration-300 sm:p-4"
            style={{ maxWidth: viewport === 'mobile' ? '280px' : '100%' }}
          >
            <div className="flex items-center justify-between gap-2 border-b border-zinc-100 pb-2 text-[11px]">
              <span className="truncate font-bold text-zinc-900">lumina.shop · Live Store Widget</span>
              <span className="shrink-0 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                Matches Store
              </span>
            </div>

            {embedType === 'testimonials' && (
              <div className="mt-3 flex items-start gap-2.5">
                <img src={AVATARS.elena} alt="" className="h-8 w-8 rounded-full object-cover" />
                <div>
                  <StarsRow />
                  <p className="mt-1 text-[11px] leading-relaxed text-zinc-700">
                    “Added customer stories right above checkout without disrupting our store layout.”
                  </p>
                </div>
              </div>
            )}

            {embedType === 'tour' && (
              <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-indigo-50/70 p-2.5">
                <div>
                  <div className="text-[10px] font-bold text-[#5B5FEF]">Step 1 · Quick Overview</div>
                  <div className="text-[11px] font-medium text-zinc-800">
                    Click through our interactive guide before booking.
                  </div>
                </div>
                <span className="rounded-md bg-[#5B5FEF] px-2.5 py-1 text-[10px] font-semibold text-white">
                  Explore
                </span>
              </div>
            )}

            {embedType === '3d' && (
              <div className="mt-2 flex items-center justify-between gap-3">
                <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-gradient-to-b from-slate-900 to-zinc-950 ring-1 ring-white/10">
                  <Real3DViewer colorHex="#5B5FEF" autoRotate className="h-full w-full" />
                </div>
                <div className="min-w-0 text-[11px]">
                  <div className="truncate font-bold text-zinc-900">Studio Pro ANC</div>
                  <div className="text-zinc-500">4 Finish Swatches · Mobile AR</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
