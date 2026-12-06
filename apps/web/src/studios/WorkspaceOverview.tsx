import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  BarChart3,
  Box,
  Check,
  Code2,
  Copy,
  ExternalLink,
  Film,
  Layers,
  MessageSquareQuote,
  MousePointerClick,
  Palette,
  Sparkles,
  Star,
} from 'lucide-react';
import { api, ApiError } from '../api/client';
import { useToast } from '../components/ToastProvider';
import { useStudioStore } from '../store/studioStore';
import type { BrandKit, StudioId, TestimonialLayoutVariant, Workspace } from '../types/showcraft';

interface WorkspaceOverviewProps {
  workspace: Workspace;
  brandKit: BrandKit;
  onNavigate: (path: string) => void;
  onOpenEmbed: (slug: string, studioType: StudioId, layout?: TestimonialLayoutVariant) => void;
}

export default function WorkspaceOverview({
  workspace,
  brandKit,
  onNavigate,
  onOpenEmbed,
}: WorkspaceOverviewProps) {
  const { notify } = useToast();
  const qc = useQueryClient();
  const activeWorkspaceId = useStudioStore((s) => s.activeWorkspaceId);
  const [copiedCollector, setCopiedCollector] = useState(false);

  const { data: overview, isLoading } = useQuery({
    queryKey: ['workspace-overview', activeWorkspaceId],
    queryFn: api.getWorkspaceOverview,
    staleTime: 15_000,
  });

  const approveMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'pending' | 'approved' }) =>
      api.updateTestimonialStatus(id, status),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['workspace-overview', activeWorkspaceId] });
      void qc.invalidateQueries({ queryKey: ['testimonials'] });
      notify('Updated testimonial status');
    },
    onError: (err) => {
      notify(err instanceof ApiError ? err.message : 'Unable to update review status', 'error');
    },
  });

  const collectUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/collect/${encodeURIComponent(workspace.slug)}`
      : `/collect/${workspace.slug}`;

  const copyCollector = async () => {
    try {
      await navigator.clipboard.writeText(collectUrl);
      setCopiedCollector(true);
      notify('Collector link copied');
      setTimeout(() => setCopiedCollector(false), 1800);
    } catch {
      notify('Copy failed', 'error');
    }
  };

  const counts = overview?.counts;
  const analytics = overview?.analytics;
  const recent = overview?.recent;

  const studioCards = [
    {
      title: 'Social Proof & Collector',
      metric: `${counts?.approvedTestimonials ?? 0} approved · ${counts?.testimonials ?? 0} total`,
      desc: 'Collect 30s customer videos, import G2/X/CSV reviews, and embed bento/FOMO widgets.',
      path: '/app/testimonials',
      cta: 'Open Testimonials',
      icon: MessageSquareQuote,
      accent: '#10B981',
    },
    {
      title: 'Social Carousel Studio',
      metric: `${counts?.decks ?? 0} decks saved`,
      desc: 'Design multi-slide LinkedIn & ad carousels with Brand Kit colors, PNG ZIP & PDF exports.',
      path: '/app/social',
      cta: 'Design Carousel',
      icon: Layers,
      accent: brandKit.primaryColor,
    },
    {
      title: 'Interactive Product Tours',
      metric: `${counts?.tours ?? 0} live walkthroughs`,
      desc: 'Capture screens cleanly, pin pan-and-zoom hotspots, redact PII, and export animated GIFs.',
      path: '/app/tours',
      cta: 'Build Walkthrough',
      icon: MousePointerClick,
      accent: '#6366F1',
    },
    {
      title: '3D & Room AR Studio',
      metric: `${counts?.showcases3d ?? 0} interactive models`,
      desc: 'Customize finish color swatches, pin hardware hotspots, and generate phone Scan-to-AR QR links.',
      path: '/app/3d',
      cta: 'Open 3D Studio',
      icon: Box,
      accent: '#F59E0B',
    },
    {
      title: 'Short-Form Video Reels',
      metric: `${counts?.videos ?? 0} reel projects`,
      desc: 'Generate timed 30s scripts, sync voice/music audio, and render 1080×1920 MP4 videos.',
      path: '/app/video',
      cta: 'Create Video Reel',
      icon: Film,
      accent: '#EC4899',
    },
  ];

  const funnelStats = [
    { label: 'Embed Views', value: analytics?.totalViews ?? 0, pct: 100 },
    {
      label: 'Video Plays',
      value: analytics?.videoPlays ?? 0,
      pct: analytics?.totalViews ? Math.min(100, Math.round(((analytics.videoPlays || 0) / analytics.totalViews) * 100)) : 28,
    },
    {
      label: 'Tour Completions',
      value: analytics?.tourCompletions ?? 0,
      pct: analytics?.totalViews ? Math.min(100, Math.round(((analytics.tourCompletions || 0) / analytics.totalViews) * 100)) : 34,
    },
    {
      label: '3D AR Opens',
      value: analytics?.arOpens ?? 0,
      pct: analytics?.totalViews ? Math.min(100, Math.round(((analytics.arOpens || 0) / analytics.totalViews) * 100)) : 19,
    },
    {
      label: 'Buyer CTA Clicks',
      value: analytics?.ctaClicks ?? 0,
      pct: analytics?.totalViews ? Math.min(100, Math.round(((analytics.ctaClicks || 0) / analytics.totalViews) * 100)) : 22,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Command Header Banner */}
      <section className="relative overflow-hidden rounded-xl border border-[#27272A] bg-gradient-to-br from-[#12141E] via-[#111113] to-[#0D0F17] p-5 sm:p-6">
        <div
          className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full opacity-20 blur-3xl"
          style={{ backgroundColor: brandKit.primaryColor }}
        />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#27272A] bg-[#0A0A0B] px-2.5 py-0.5 text-[11px] font-semibold text-zinc-200">
                <Sparkles className="h-3 w-3 text-[#6366F1]" />
                {workspace.name}
              </span>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                {overview?.planTier === 'agency'
                  ? 'Ultimate Plan'
                  : overview?.planTier === 'pro'
                    ? 'Pro Plan'
                    : overview?.trialActive
                      ? `Starter · 3-Day Trial (${overview.trialDaysRemaining}d left)`
                      : 'Starter'}
              </span>
            </div>
            <h1 className="mt-2.5 text-xl font-bold tracking-tight text-white sm:text-2xl">
              Workspace Command Center
            </h1>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-zinc-400 sm:text-sm">
              Create interactive proof, guided product tours, 3D &amp; AR showcases, social decks,
              and short-form video synced directly to your Brand Kit.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void copyCollector()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#0A0A0B] px-3 py-2 text-xs font-medium text-zinc-200 hover:border-zinc-500"
            >
              {copiedCollector ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedCollector ? 'Copied Collector' : 'Copy Review Link'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/app/brand-kit')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#0A0A0B] px-3 py-2 text-xs font-medium text-zinc-200 hover:border-zinc-500"
            >
              <Palette className="h-3.5 w-3.5" />
              Brand Kit
            </button>
            <button
              type="button"
              onClick={() =>
                onOpenEmbed(workspace.slug, 'testimonial', brandKit.defaultTestimonialLayout || 'bento')
              }
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white shadow-lg"
              style={{ backgroundColor: brandKit.primaryColor }}
            >
              <Code2 className="h-3.5 w-3.5" />
              Get Embed Code
            </button>
          </div>
        </div>

        {/* Brand Tokens Strip */}
        <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-white/10 pt-4 text-[11px] text-zinc-400">
          <div className="flex items-center gap-2">
            <span>Brand Palette:</span>
            {[brandKit.primaryColor, brandKit.secondaryColor, brandKit.bgColor].map((c, idx) => (
              <span
                key={idx}
                title={c}
                className="h-4 w-4 rounded-full border border-white/20"
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <span>
            Fonts: <strong className="text-zinc-200">{brandKit.headingFont}</strong> /{' '}
            <strong className="text-zinc-200">{brandKit.bodyFont}</strong>
          </span>
          <span>
            Team Seats: <strong className="text-zinc-200">{counts?.members ?? 1}</strong>
          </span>
        </div>
      </section>

      {/* 5 Creation Studios Quick-Launch Grid */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-100">Creation Studios</h2>
          <span className="text-[11px] text-zinc-500">Select any module to create &amp; publish</span>
        </div>
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {studioCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.path}
                className="group flex flex-col justify-between rounded-xl border border-[#27272A] bg-[#111113] p-4 transition hover:border-zinc-600"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#0A0A0B]"
                      style={{ color: card.accent }}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="rounded-full border border-[#27272A] bg-[#0A0A0B] px-2.5 py-0.5 text-[10px] font-medium text-zinc-300">
                      {isLoading ? '...' : card.metric}
                    </span>
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-white">{card.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">{card.desc}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#27272A]/80">
                  <button
                    type="button"
                    onClick={() => onNavigate(card.path)}
                    className="inline-flex w-full items-center justify-between rounded-lg bg-[#0A0A0B] px-3 py-2 text-xs font-medium text-zinc-200 transition group-hover:bg-zinc-800/80 group-hover:text-white"
                  >
                    <span>{card.cta}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>
              </div>
            );
          })}

          {/* Live Analytics Summary Card */}
          <div className="flex flex-col justify-between rounded-xl border border-[#27272A] bg-[#111113] p-4">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <BarChart3 className="h-4 w-4 text-emerald-400" />
                  Live Widget Engagement
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/app/billing')}
                  className="text-[11px] text-indigo-400 hover:text-indigo-300"
                >
                  Full Report →
                </button>
              </div>
              <div className="mt-3 space-y-2.5">
                {funnelStats.map((st) => (
                  <div key={st.label} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-zinc-400">{st.label}</span>
                      <span className="font-mono font-semibold text-zinc-100">{st.value}</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(4, st.pct)}%`,
                          backgroundColor: brandKit.primaryColor,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Recent Reviews & Live Shareable Assets */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Recent Testimonials Queue */}
        <div className="rounded-xl border border-[#27272A] bg-[#111113] p-4 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#27272A] pb-3">
            <h3 className="text-sm font-semibold text-zinc-100">Recent Customer Proof</h3>
            <button
              type="button"
              onClick={() => onNavigate('/app/testimonials')}
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
            >
              Manage Queue →
            </button>
          </div>
          <div className="mt-3 space-y-2.5">
            {(recent?.testimonials ?? []).length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#27272A] p-5 text-center text-xs text-zinc-500">
                No testimonials yet — share your Collector Link or import from G2/CSV.
              </div>
            ) : (
              (recent?.testimonials ?? []).map((t) => (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#27272A] bg-[#0A0A0B] p-3 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white">{t.authorName}</span>
                      <span className="flex gap-0.5 text-amber-400">
                        {Array.from({ length: t.rating }).map((_, i) => (
                          <Star key={i} className="h-3 w-3 fill-amber-400" />
                        ))}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-zinc-400">“{t.content}”</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      approveMutation.mutate({
                        id: t.id,
                        status: t.status === 'approved' ? 'pending' : 'approved',
                      })
                    }
                    className={`shrink-0 rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                      t.status === 'approved'
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                        : 'border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
                    }`}
                  >
                    {t.status === 'approved' ? 'Approved' : 'Approve'}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Published Share Links */}
        <div className="rounded-xl border border-[#27272A] bg-[#111113] p-4 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#27272A] pb-3">
            <h3 className="text-sm font-semibold text-zinc-100">Live Public Links</h3>
            <span className="text-[11px] text-zinc-500">Share directly with buyers</span>
          </div>
          <div className="mt-3 space-y-2 text-xs">
            <a
              href={`/collect/${encodeURIComponent(workspace.slug)}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-lg border border-[#27272A] bg-[#0A0A0B] px-3 py-2.5 hover:border-zinc-500"
            >
              <span className="font-medium text-zinc-200">Hosted Review Collector Form</span>
              <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
            </a>
            {(recent?.tours ?? []).slice(0, 2).map((tour) => (
              <a
                key={tour.id}
                href={`/view/tour/${encodeURIComponent(tour.slug)}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-lg border border-[#27272A] bg-[#0A0A0B] px-3 py-2.5 hover:border-zinc-500"
              >
                <span className="truncate font-medium text-zinc-200">
                  Tour · {tour.title}
                </span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
              </a>
            ))}
            {(recent?.showcases3d ?? []).slice(0, 2).map((sc) => (
              <a
                key={sc.id}
                href={`/view/3d/${encodeURIComponent(sc.slug)}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-lg border border-[#27272A] bg-[#0A0A0B] px-3 py-2.5 hover:border-zinc-500"
              >
                <span className="truncate font-medium text-zinc-200">
                  3D/AR · {sc.title}
                </span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
