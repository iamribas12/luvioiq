import '@google/model-viewer';
import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink, Smartphone } from 'lucide-react';
import { api } from '../api/client';
import { LuvioLogo } from '../components/ShowCraftLogo';
import {
  applyModelColorSwatch,
  type ModelViewerWithMaterial,
} from '../utils/modelMaterial';

interface Public3DViewPageProps {
  slug: string;
  onNavigateHome: () => void;
}

export default function Public3DViewPage({
  slug,
  onNavigateHome,
}: Public3DViewPageProps) {
  const autoAR =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('ar') === '1';

  const viewerRef = useRef<ModelViewerWithMaterial | null>(null);
  const [selectedColor, setSelectedColor] = useState<string>('');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-3d', slug],
    queryFn: () => api.getPublicShowcase3D(slug),
    retry: false,
  });

  const showcase = data?.showcase3d;
  const brand = data?.brandKit;
  const swatches = showcase?.color_swatches ?? [];
  const activeSwatch = selectedColor || swatches[0]?.hex || '';

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || !showcase) return;

    const handleLoad = () => {
      if (activeSwatch) {
        applyModelColorSwatch(viewer, activeSwatch);
      }
      if (autoAR) {
        try {
          viewer.activateAR?.();
        } catch {
          // Browsers often require direct user tap to launch Quick Look / Scene Viewer
        }
      }
    };

    viewer.addEventListener('load', handleLoad);
    if (activeSwatch) {
      applyModelColorSwatch(viewer, activeSwatch);
    }
    return () => viewer.removeEventListener('load', handleLoad);
  }, [showcase, activeSwatch, autoAR]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0A0A0B] text-sm text-zinc-400">
        Loading 3D showcase...
      </div>
    );
  }

  if (isError || !showcase) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0A0A0B] px-4 text-center text-zinc-200">
        <h1 className="text-lg font-semibold">3D showcase not found</h1>
        <p className="mt-1 text-xs text-zinc-400">
          The 3D model “{slug}” could not be found or is no longer published.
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

  const primary = brand?.primaryColor || '#2563EB';
  const modelSrc =
    showcase.modelUrl ||
    '/models/studio-headphones.glb';

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-zinc-100">
      <header className="border-b border-[#27272A] bg-[#111113]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onNavigateHome}
              className="flex items-center gap-2 text-left"
            >
              <LuvioLogo />
            </button>
            <div className="border-l border-[#27272A] pl-3">
              <h1 className="text-sm font-semibold text-white">{showcase.title}</h1>
              <p className="text-[11px] text-zinc-500">Interactive 3D & AR Product View</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => viewerRef.current?.activateAR?.()}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-1.5 text-xs font-medium text-white hover:border-zinc-500"
            >
              <Smartphone className="h-3.5 w-3.5" />
              View in AR
            </button>
            {showcase.buy_now_url && (
              <a
                href={showcase.buy_now_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-white"
                style={{ backgroundColor: primary }}
              >
                Buy {showcase.price_label || 'Now'}
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="overflow-hidden rounded-lg border border-[#27272A] bg-[#111113]">
          <div className="relative h-[68vh] min-h-[420px] bg-[#0A0A0B]">
            <model-viewer
              ref={(el: HTMLElement | null) => {
                viewerRef.current = el as ModelViewerWithMaterial | null;
              }}
              src={modelSrc}
              poster={showcase.posterUrl}
              alt={showcase.title}
              ar
              ar-modes="webxr scene-viewer quick-look"
              camera-controls
              auto-rotate
              shadow-intensity="1"
              style={{ width: '100%', height: '100%' }}
            >
              {(showcase.hotspots ?? []).map((hs, idx) => (
                <button
                  key={`${hs.label}-${idx}`}
                  slot={`hotspot-${idx}`}
                  data-position={hs.position}
                  data-normal={hs.normal || '0m 1m 0m'}
                  type="button"
                  className="rounded-md border border-[#27272A] bg-[#111113] px-2.5 py-1 text-xs font-medium text-white"
                  title={hs.detail}
                >
                  {hs.label}
                </button>
              ))}
            </model-viewer>

            {swatches.length > 0 && (
              <div className="absolute bottom-4 left-4 flex flex-wrap items-center gap-2 rounded-lg border border-[#27272A] bg-[#111113]/95 px-3 py-2 backdrop-blur">
                <span className="text-[11px] font-medium text-zinc-400">Finish</span>
                {swatches.map((swatch) => {
                  const active = activeSwatch === swatch.hex;
                  return (
                    <button
                      key={`${swatch.name}-${swatch.hex}`}
                      type="button"
                      onClick={() => {
                        setSelectedColor(swatch.hex);
                        applyModelColorSwatch(viewerRef.current, swatch.hex);
                      }}
                      title={swatch.name}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] transition ${
                        active
                          ? 'border-white bg-zinc-800 text-white'
                          : 'border-[#27272A] bg-[#0A0A0B] text-zinc-300 hover:border-zinc-500'
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-white/25"
                        style={{ backgroundColor: swatch.hex }}
                      />
                      {swatch.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#27272A] px-5 py-3 text-xs text-zinc-400">
            <span>Drag to orbit · Pinch or scroll to zoom</span>
            <button
              type="button"
              onClick={onNavigateHome}
              className="text-zinc-300 hover:text-white"
            >
              Powered by LuvioIQ
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
