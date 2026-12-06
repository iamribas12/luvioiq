import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ChevronLeft, ChevronRight, ExternalLink, RotateCcw } from 'lucide-react';
import { api } from '../api/client';
import { LuvioWordmark } from '../components/ShowCraftLogo';

interface PublicTourViewPageProps {
  slug: string;
  onNavigateHome: () => void;
}

export default function PublicTourViewPage({
  slug,
  onNavigateHome,
}: PublicTourViewPageProps) {
  const [stepIdx, setStepIdx] = useState(0);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-tour', slug],
    queryFn: () => api.getPublicTour(slug),
    retry: false,
  });

  const tour = data?.tour;
  const brand = data?.brandKit;
  const steps = tour?.steps ?? [];
  const step = steps[stepIdx] ?? steps[0];

  useEffect(() => {
    if (!tour) return;
    void fetch('/api/v1/public/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({ widgetType: 'tour', targetSlug: slug, eventName: 'view' }),
    }).catch(() => undefined);
  }, [tour, slug]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0A0A0B] text-sm text-zinc-400">
        Loading interactive walkthrough...
      </div>
    );
  }

  if (isError || !tour) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0A0A0B] px-4 text-center text-zinc-200">
        <h1 className="text-lg font-semibold">Product tour not found</h1>
        <p className="mt-1 text-xs text-zinc-400">
          The walkthrough “{slug}” could not be found or is no longer published.
        </p>
        <button
          type="button"
          onClick={onNavigateHome}
          className="mt-4 rounded-md border border-[#27272A] bg-[#111113] px-4 py-2 text-xs font-medium text-white hover:border-zinc-500"
        >
          Back to LuvioIQ
        </button>
      </div>
    );
  }

  const primary = brand?.primaryColor || '#5B5FEF';
  const zoom = step ? Math.max(1, step.zoom_scale || 1) : 1;
  const panX = step && zoom > 1 ? (50 - step.x_percent) * 0.45 : 0;
  const panY = step && zoom > 1 ? (50 - step.y_percent) * 0.45 : 0;

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-zinc-100">
      <header className="border-b border-[#27272A] bg-[#111113]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onNavigateHome}
              className="rounded-md border border-[#27272A] p-1.5 text-zinc-400 hover:text-white"
              aria-label="Back"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <LuvioWordmark isDark className="h-5 w-auto" />
          </div>
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span>
              Step {stepIdx + 1} of {Math.max(1, steps.length)}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-white sm:text-2xl">{tour.title}</h1>
            <p className="mt-0.5 text-xs text-zinc-400">
              Click highlighted pins or use Next to walk through each feature.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setStepIdx(0)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#111113] px-3 py-1.5 text-xs text-zinc-300 hover:border-zinc-500"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart Tour
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#27272A] bg-[#111113] shadow-2xl">
          <div className="h-1 w-full bg-zinc-900">
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${((stepIdx + 1) / Math.max(1, steps.length)) * 100}%`,
                backgroundColor: primary,
              }}
            />
          </div>

          {tour.frame_style === 'browser' && (
            <div className="flex items-center gap-1.5 border-b border-[#27272A] bg-[#0A0A0B] px-3.5 py-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
              <span className="ml-2 rounded bg-[#111113] px-2.5 py-0.5 text-[11px] text-zinc-500">
                Interactive Demo · {tour.slug}
              </span>
            </div>
          )}

          {tour.frame_style === 'checklist' && (
            <div className="flex flex-wrap gap-1.5 border-b border-[#27272A] bg-[#0A0A0B] px-4 py-2.5">
              {steps.map((st, idx) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStepIdx(idx)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                    idx === stepIdx ? 'text-white' : 'bg-[#111113] text-zinc-400 hover:text-zinc-200'
                  }`}
                  style={idx === stepIdx ? { backgroundColor: primary } : undefined}
                >
                  {idx + 1}. {st.title}
                </button>
              ))}
            </div>
          )}

          <div className="relative h-[380px] overflow-hidden bg-[#0A0A0B] sm:h-[480px]">
            <div
              className="relative h-full w-full transition-transform duration-500 ease-out"
              style={{
                transform: `translate3d(${panX}%, ${panY}%, 0) scale(${zoom})`,
                transformOrigin: 'center center',
              }}
            >
              {step?.imageUrl ? (
                <img
                  src={step.imageUrl}
                  alt={step.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="grid h-full grid-cols-12 gap-3 p-6">
                  <div className="col-span-3 rounded-lg border border-[#27272A] bg-[#111113] p-3" />
                  <div className="col-span-9 rounded-lg border border-[#27272A] bg-[#111113] p-4" />
                </div>
              )}

              {(step?.blur_regions ?? []).map((b) => (
                <div
                  key={b.id}
                  style={{
                    left: `${b.x_percent}%`,
                    top: `${b.y_percent}%`,
                    width: `${b.width_percent}%`,
                    height: `${b.height_percent}%`,
                    backdropFilter: 'blur(8px)',
                  }}
                  className="pointer-events-none absolute rounded border border-white/15 bg-zinc-950/35"
                />
              ))}

              {step && (
                <button
                  type="button"
                  onClick={() => setStepIdx((i) => (i + 1) % Math.max(1, steps.length))}
                  style={{
                    left: `${step.x_percent}%`,
                    top: `${step.y_percent}%`,
                    backgroundColor: primary,
                  }}
                  className="pin-pulse absolute -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-xs font-bold text-white shadow-xl"
                  aria-label={`Highlight ${step.title}`}
                >
                  {stepIdx + 1}
                </button>
              )}
            </div>
          </div>

          {step && (
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#27272A] bg-[#111113] p-4 sm:px-6">
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-bold text-white">{step.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">{step.description}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStepIdx((i) => (i - 1 + steps.length) % Math.max(1, steps.length))}
                  className="inline-flex items-center gap-1 rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-2 text-xs text-zinc-300 hover:border-zinc-500"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                {step.cta_url && step.cta_url !== '#' ? (
                  <a
                    href={step.cta_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-md px-3.5 py-2 text-xs font-semibold text-white"
                    style={{ backgroundColor: primary }}
                  >
                    {step.cta_text || 'Learn More'}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (stepIdx === steps.length - 1) {
                        void fetch('/api/v1/public/events', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          keepalive: true,
                          body: JSON.stringify({
                            widgetType: 'tour',
                            targetSlug: slug,
                            eventName: 'step_complete',
                          }),
                        }).catch(() => undefined);
                      }
                      setStepIdx((i) => (i + 1) % Math.max(1, steps.length));
                    }}
                    className="inline-flex items-center gap-1 rounded-md px-3.5 py-2 text-xs font-semibold text-white"
                    style={{ backgroundColor: primary }}
                  >
                    {step.cta_text || 'Next Step'}
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
