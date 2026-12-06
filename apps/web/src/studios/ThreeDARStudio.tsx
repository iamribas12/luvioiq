import '@google/model-viewer';
import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Code2, Copy, ExternalLink, Plus, QrCode, Trash2, Upload } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { api, ApiError } from '../api/client';
import { MobilePaneTabs, type StudioPane } from '../components/MobilePaneTabs';
import { StudioSkeleton } from '../components/Skeleton';
import { useToast } from '../components/ToastProvider';
import { useStudioStore } from '../store/studioStore';
import {
  applyModelColorSwatch,
  type ModelViewerWithMaterial,
} from '../utils/modelMaterial';
import type {
  BrandKit,
  ColorSwatch3D,
  Hotspot3D,
  Showcase3D,
  Showcase3DVariant,
} from '../types/showcraft';

interface ThreeDARStudioProps {
  brandKit: BrandKit;
  onOpenEmbed: (slug: string) => void;
}

const VARIANTS: Array<{ id: Showcase3DVariant; label: string }> = [
  { id: 'dark_pedestal', label: 'Dark Pedestal' },
  { id: 'studio_light', label: 'Studio Light' },
  { id: 'split_ecommerce', label: 'Split E-commerce' },
];

const PRESET_MODELS = [
  { name: 'Studio Headphones', url: '/models/studio-headphones.glb' },
  { name: 'Astronaut', url: 'https://modelviewer.dev/shared-assets/models/Astronaut.glb' },
  { name: 'Flight Suit', url: 'https://modelviewer.dev/shared-assets/models/NeilArmstrong.glb' },
];

export default function ThreeDARStudio({ brandKit, onOpenEmbed }: ThreeDARStudioProps) {
  const { notify } = useToast();
  const [mobilePane, setMobilePane] = useState<StudioPane>('canvas');
  const qc = useQueryClient();
  const viewerRef = useRef<ModelViewerWithMaterial | null>(null);
  const activeWorkspaceId = useStudioStore((s) => s.activeWorkspaceId);

  const { data: showcases = [], isLoading: isLoadingShowcases } = useQuery({
    queryKey: ['showcases-3d', activeWorkspaceId],
    queryFn: api.listShowcases3D,
  });

  const [active, setActive] = useState<Showcase3D | null>(null);
  const [selectedSwatchHex, setSelectedSwatchHex] = useState<string>('');
  const [newSwatchName, setNewSwatchName] = useState('Matte Slate');
  const [newSwatchHex, setNewSwatchHex] = useState('#334155');
  const [showQrOverlay, setShowQrOverlay] = useState(false);
  const [placingHotspot, setPlacingHotspot] = useState(false);
  const [cameraOrbit, setCameraOrbit] = useState('0deg 75deg 105%');
  const [exposure, setExposure] = useState(1);
  const [copiedArLink, setCopiedArLink] = useState(false);
  const [newLabel, setNewLabel] = useState('Dimensions');
  const [newDetail, setNewDetail] = useState('Precision machined aluminum chassis');
  const [uploadStatus, setUploadStatus] = useState('');
  const [saveMessage, setSaveMessage] = useState('');

  useEffect(() => {
    setActive(null);
    setSelectedSwatchHex('');
  }, [activeWorkspaceId]);

  useEffect(() => {
    if (active) return;
    if (showcases.length > 0) {
      setActive(showcases[0]);
      return;
    }
    if (!isLoadingShowcases) {
      setActive({
        id: `3d-draft-${Date.now()}`,
        workspaceId: activeWorkspaceId,
        title: 'Studio Reference Headphones',
        slug: `showcase-${Math.random().toString(36).slice(2, 7)}`,
        model_r2_key: '/models/studio-headphones.glb',
        poster_r2_key: '',
        modelUrl: '/models/studio-headphones.glb',
        variant: 'studio_light',
        hotspots: [
          {
            position: '0.02m 0.18m 0.08m',
            normal: '0m 1m 0m',
            label: 'Primary Finish',
            detail: 'Click finish colors below to preview your product in different shades.',
          },
        ],
        color_swatches: [
          { name: 'Indigo Accent', hex: '#5B5FEF' },
          { name: 'Matte Slate', hex: '#334155' },
        ],
        buy_now_url: 'https://example.com/product',
        price_label: '$249',
        createdAt: new Date().toISOString(),
      });
    }
  }, [showcases, isLoadingShowcases, active, activeWorkspaceId]);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || !selectedSwatchHex) return;
    const onLoad = () => applyModelColorSwatch(viewer, selectedSwatchHex);
    viewer.addEventListener('load', onLoad);
    applyModelColorSwatch(viewer, selectedSwatchHex);
    return () => viewer.removeEventListener('load', onLoad);
  }, [selectedSwatchHex, active?.modelUrl]);

  const saveMutation = useMutation({
    mutationFn: (item: Showcase3D) =>
      showcases.some((s) => s.id === item.id)
        ? api.updateShowcase3D(item.id, item)
        : api.createShowcase3D(item),
    onSuccess: (saved) => {
      setActive(saved);
      void qc.invalidateQueries({ queryKey: ['showcases-3d', activeWorkspaceId] });
      void qc.invalidateQueries({ queryKey: ['billing-usage'] });
      setSaveMessage('Saved');
      notify('3D showcase saved');
      setTimeout(() => setSaveMessage(''), 1800);
    },
    onError: (err) => {
      notify(err instanceof ApiError ? err.message : 'Failed to save 3D showcase', 'error');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteShowcase3D(id),
    onSuccess: (_res, id) => {
      void qc.invalidateQueries({ queryKey: ['showcases-3d', activeWorkspaceId] });
      void qc.invalidateQueries({ queryKey: ['billing-usage'] });
      if (active?.id === id) setActive(null);
      notify('3D showcase deleted');
    },
    onError: (err) => {
      notify(err instanceof ApiError ? err.message : 'Failed to delete 3D showcase', 'error');
    },
  });

  const handleModelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !active) return;
    const localUrl = URL.createObjectURL(file);
    setActive({ ...active, modelUrl: localUrl });
    setUploadStatus(`Uploading ${file.name}...`);

    try {
      const uploaded = await api.uploadFile(file, '3d_ar');
      setActive((prev) =>
        prev
          ? {
              ...prev,
              model_r2_key: uploaded.objectKey,
              modelUrl: uploaded.publicUrl,
            }
          : prev,
      );
      setUploadStatus(`Uploaded ${file.name}`);
      notify(`Uploaded ${file.name}`);
    } catch (err) {
      setUploadStatus('Upload failed');
      notify(err instanceof ApiError ? err.message : 'Model upload failed', 'error');
    }
  };

  const handlePosterUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !active) return;
    setUploadStatus(`Uploading poster ${file.name}...`);
    try {
      const uploaded = await api.uploadFile(file, '3d_ar');
      setActive((prev) =>
        prev
          ? {
              ...prev,
              poster_r2_key: uploaded.objectKey,
              posterUrl: uploaded.publicUrl,
            }
          : prev,
      );
      setUploadStatus(`Uploaded poster ${file.name}`);
      notify(`Poster image ${file.name} uploaded`);
    } catch (err) {
      setUploadStatus('Poster upload failed');
      notify(err instanceof ApiError ? err.message : 'Poster upload failed', 'error');
    }
  };

  const handleSurfaceClick = (e: React.MouseEvent<HTMLElement>) => {
    if (!placingHotspot || !active) return;
    const mv = viewerRef.current;
    const hit = mv?.positionAndNormalFromPoint?.(e.clientX, e.clientY);
    const position = hit ? hit.position.toString() : '0m 1.2m 0.2m';
    const normal = hit ? hit.normal.toString() : '0m 1m 0m';

    const nextHotspot: Hotspot3D = {
      position,
      normal,
      label: newLabel.trim() || 'Feature',
      detail: newDetail.trim() || 'Product specification',
    };
    setActive({
      ...active,
      hotspots: [...(active.hotspots ?? []), nextHotspot],
    });
    setPlacingHotspot(false);
  };

  if (!active) {
    return <StudioSkeleton />;
  }

  const modelSrc =
    active.modelUrl || 'https://modelviewer.dev/shared-assets/models/Astronaut.glb';
  const stageBg = active.variant === 'studio_light' ? '#F4F4F5' : '#0A0A0B';

  return (
    <div>
      <MobilePaneTabs
        activePane={mobilePane}
        onChange={setMobilePane}
        listLabel="Pins"
        propertiesLabel="Settings"
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left/Center: 3D Stage */}
      <div
        className={`lg:col-span-8 lg:block ${
          mobilePane === 'canvas' ? 'block' : 'hidden'
        }`}
      >
        <div className="rounded-lg border border-[#27272A] bg-[#111113] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-[#27272A] pb-3">
            <div>
              <h2 className="text-sm font-semibold text-zinc-100">{active.title}</h2>
              <p className="text-xs text-zinc-500">
                {placingHotspot
                  ? 'Click anywhere on the 3D model surface to attach a pin'
                  : 'Drag to orbit · Scroll to zoom · AR ready on iOS & Android'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {showcases.length > 0 && (
                <select
                  value={active.id}
                  onChange={(e) => {
                    const chosen = showcases.find((s) => s.id === e.target.value);
                    if (chosen) {
                      setActive(chosen);
                      setSelectedSwatchHex('');
                    }
                  }}
                  className="rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-zinc-200 focus:border-zinc-500 focus:outline-none"
                >
                  {!showcases.some((s) => s.id === active.id) && (
                    <option value={active.id}>{active.title} (Unsaved)</option>
                  )}
                  {showcases.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={() => {
                  setActive({
                    id: `3d-draft-${Date.now()}`,
                    workspaceId: activeWorkspaceId,
                    title: 'New 3D Showcase',
                    slug: `showcase-${Math.random().toString(36).slice(2, 7)}`,
                    model_r2_key: '/models/studio-headphones.glb',
                    poster_r2_key: '',
                    modelUrl: '/models/studio-headphones.glb',
                    variant: 'studio_light',
                    hotspots: [],
                    color_swatches: [
                      { name: 'Cobalt', hex: '#2563EB' },
                      { name: 'Obsidian', hex: '#18181B' },
                    ],
                    buy_now_url: 'https://example.com/product',
                    price_label: '$299',
                    createdAt: new Date().toISOString(),
                  });
                  setSelectedSwatchHex('');
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
              >
                <Plus className="h-3.5 w-3.5" />
                New
              </button>
              <button
                type="button"
                onClick={() => saveMutation.mutate(active)}
                disabled={saveMutation.isPending}
                className="inline-flex items-center gap-1 rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
              >
                {saveMessage ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : null}
                {saveMutation.isPending ? 'Saving...' : saveMessage || 'Save Showcase'}
              </button>
              {showcases.some((s) => s.id === active.id) && (
                <button
                  type="button"
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate(active.id)}
                  className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                  aria-label="Delete 3D Showcase"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowQrOverlay((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium ${
                  showQrOverlay
                    ? 'border-zinc-500 bg-zinc-800 text-white'
                    : 'border-[#27272A] bg-[#0A0A0B] text-zinc-200 hover:border-zinc-500'
                }`}
              >
                <QrCode className="h-3.5 w-3.5" />
                Scan for AR
              </button>
              <button
                type="button"
                onClick={() => onOpenEmbed(active.slug)}
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-white"
                style={{ backgroundColor: brandKit.primaryColor }}
              >
                <Code2 className="h-3.5 w-3.5" />
                Embed 3D
              </button>
            </div>
          </div>

          <div
            className={`grid overflow-hidden rounded-md border border-[#27272A] ${
              active.variant === 'split_ecommerce'
                ? 'grid-cols-1 md:grid-cols-12'
                : 'grid-cols-1'
            }`}
          >
            <div
              className={`relative h-[440px] ${
                active.variant === 'split_ecommerce' ? 'md:col-span-7' : ''
              } ${placingHotspot ? 'cursor-crosshair' : ''}`}
              style={{ backgroundColor: stageBg }}
              onClick={handleSurfaceClick}
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {[
                    { label: 'Hero', orbit: '0deg 75deg 105%' },
                    { label: 'Side', orbit: '90deg 75deg 105%' },
                    { label: 'Top', orbit: '0deg 10deg 105%' },
                    { label: 'Reset', orbit: 'auto' },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setCameraOrbit(preset.orbit)}
                      className={`rounded border px-2 py-0.5 text-[10px] font-medium transition ${
                        cameraOrbit === preset.orbit
                          ? 'border-indigo-500 bg-indigo-500/20 text-indigo-300'
                          : 'border-[#27272A] bg-[#0A0A0B] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <label className="flex items-center gap-2 text-[10px] text-zinc-400">
                  <span>Exposure {exposure.toFixed(1)}</span>
                  <input
                    type="range"
                    min={0.6}
                    max={1.6}
                    step={0.1}
                    value={exposure}
                    onChange={(e) => setExposure(Number(e.target.value))}
                    className="h-1 w-20 accent-indigo-500"
                  />
                </label>
              </div>
              <model-viewer
                ref={(el: HTMLElement | null) => {
                  viewerRef.current = el as ModelViewerWithMaterial | null;
                }}
                src={modelSrc}
                poster={active.posterUrl}
                alt={active.title}
                ar
                ar-modes="webxr scene-viewer quick-look"
                camera-controls
                camera-orbit={cameraOrbit}
                exposure={String(exposure)}
                auto-rotate
                shadow-intensity="1"
                style={{ width: '100%', height: '100%' }}
              >
                {(active.hotspots ?? []).map((hs, idx) => (
                  <button
                    key={`${hs.label}-${idx}`}
                    slot={`hotspot-${idx}`}
                    data-position={hs.position}
                    data-normal={hs.normal || '0m 1m 0m'}
                    type="button"
                    className="rounded-md border border-[#27272A] bg-[#111113] px-2.5 py-1 text-xs font-medium text-white"
                    title={hs.detail}
                  >
                    <span
                      className="mr-1.5 inline-block h-2 w-2 rounded-full"
                      style={{ backgroundColor: brandKit.secondaryColor }}
                    />
                    {hs.label}
                  </button>
                ))}
              </model-viewer>

              {/* Live Material Swatch Bar */}
              {(active.color_swatches ?? []).length > 0 && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute bottom-3 left-3 flex flex-wrap items-center gap-1.5 rounded-md border border-[#27272A] bg-[#111113]/95 px-2.5 py-1.5 backdrop-blur"
                >
                  {(active.color_swatches ?? []).map((swatch) => {
                    const isSelected =
                      (selectedSwatchHex || active.color_swatches?.[0]?.hex) === swatch.hex;
                    return (
                      <button
                        key={`${swatch.name}-${swatch.hex}`}
                        type="button"
                        onClick={() => {
                          setSelectedSwatchHex(swatch.hex);
                          applyModelColorSwatch(viewerRef.current, swatch.hex);
                        }}
                        title={swatch.name}
                        className={`inline-flex items-center gap-1.5 rounded px-2 py-1 text-[11px] font-medium transition ${
                          isSelected
                            ? 'bg-zinc-800 text-white ring-1 ring-white/40'
                            : 'text-zinc-300 hover:bg-zinc-800/70'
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

              {/* Scan-to-AR QR Overlay */}
              {showQrOverlay && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-3 top-3 z-20 w-48 rounded-md border border-[#27272A] bg-[#111113] p-3 shadow-2xl"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold text-white">
                    <span>Scan to View in AR</span>
                    <a
                      href={`/view/3d/${encodeURIComponent(active.slug)}?ar=1`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-zinc-400 hover:text-white"
                      title="Open AR link"
                    >
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <div className="mt-2 flex justify-center rounded bg-white p-2">
                    <QRCodeSVG
                      value={`${window.location.origin}/view/3d/${encodeURIComponent(active.slug)}?ar=1`}
                      size={120}
                      bgColor="#FFFFFF"
                      fgColor="#0A0A0B"
                      level="M"
                    />
                  </div>
                  <p className="mt-2 text-[10px] leading-snug text-zinc-400">
                    Point any phone camera to preview in interactive AR on iPhone or Android.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const arUrl = `${window.location.origin}/view/3d/${encodeURIComponent(active.slug)}?ar=1`;
                      navigator.clipboard?.writeText(arUrl);
                      setCopiedArLink(true);
                      window.setTimeout(() => setCopiedArLink(false), 1800);
                    }}
                    className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded border border-[#27272A] bg-[#0A0A0B] px-2 py-1 text-[10px] font-medium text-zinc-200 hover:border-zinc-500"
                  >
                    {copiedArLink ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    {copiedArLink ? 'Copied AR Link' : 'Copy AR Link'}
                  </button>
                </div>
              )}
            </div>

            {active.variant === 'split_ecommerce' && (
              <div className="flex flex-col justify-between border-t border-[#27272A] bg-[#0A0A0B] p-6 md:col-span-5 md:border-l md:border-t-0">
                <div>
                  <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                    Interactive 3D Preview
                  </span>
                  <h3 className="mt-2 text-lg font-semibold text-white">{active.title}</h3>
                  {active.price_label && (
                    <div className="mt-2 text-xl font-bold text-white">
                      {active.price_label}
                    </div>
                  )}
                  <ul className="mt-4 space-y-2 border-t border-[#27272A] pt-4 text-xs text-zinc-400">
                    {(active.hotspots ?? []).map((hs, idx) => (
                      <li key={idx}>
                        <span className="font-medium text-zinc-200">{hs.label}:</span>{' '}
                        {hs.detail}
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={active.buy_now_url || '#'}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-6 inline-flex w-full items-center justify-center rounded-md py-2.5 text-xs font-medium text-white"
                  style={{ backgroundColor: brandKit.primaryColor }}
                >
                  Buy Now
                </a>
              </div>
            )}
          </div>

          {uploadStatus && <p className="mt-2.5 text-xs text-zinc-400">{uploadStatus}</p>}
        </div>
      </div>

      {/* Right: Properties, Variants & Surface Pins */}
      <div className="space-y-4 lg:col-span-4">
        <div
          className={`space-y-3 rounded-lg border border-[#27272A] bg-[#111113] p-4 lg:block ${
            mobilePane === 'properties' ? 'block' : 'hidden'
          }`}
        >
          <h3 className="text-sm font-medium text-zinc-100">Showcase Settings</h3>

          <div>
            <label className="block text-[11px] font-medium text-zinc-400">Title</label>
            <input
              type="text"
              value={active.title}
              onChange={(e) => setActive({ ...active, title: e.target.value })}
              className="mt-1 w-full rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-400">Display Variant</label>
            <div className="mt-1 grid grid-cols-1 gap-1.5">
              {VARIANTS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setActive({ ...active, variant: v.id })}
                  className={`rounded-md border px-3 py-1.5 text-left text-xs ${
                    active.variant === v.id
                      ? 'border-zinc-500 bg-zinc-800 text-white'
                      : 'border-[#27272A] bg-[#0A0A0B] text-zinc-400'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>

          {active.variant === 'split_ecommerce' && (
            <div className="grid grid-cols-2 gap-2 border-t border-[#27272A] pt-3">
              <div>
                <label className="block text-[11px] font-medium text-zinc-400">Price Label</label>
                <input
                  type="text"
                  value={active.price_label}
                  onChange={(e) => setActive({ ...active, price_label: e.target.value })}
                  placeholder="$299"
                  className="mt-1 w-full rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-zinc-400">Buy Now URL</label>
                <input
                  type="text"
                  value={active.buy_now_url}
                  onChange={(e) => setActive({ ...active, buy_now_url: e.target.value })}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-white"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-[#27272A] bg-[#0A0A0B] p-3 text-center hover:border-zinc-500">
              <Upload className="h-4 w-4 text-zinc-400" />
              <span className="mt-1.5 text-xs font-medium text-zinc-200">
                Upload .glb / .gltf
              </span>
              <input
                type="file"
                accept=".glb,.gltf,.usdz"
                onChange={handleModelUpload}
                className="hidden"
              />
            </label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-[#27272A] bg-[#0A0A0B] p-3 text-center hover:border-zinc-500">
              <Upload className="h-4 w-4 text-zinc-400" />
              <span className="mt-1.5 text-xs font-medium text-zinc-200">
                Upload Poster Image
              </span>
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp"
                onChange={handlePosterUpload}
                className="hidden"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {PRESET_MODELS.map((p) => (
              <button
                key={p.url}
                type="button"
                onClick={() => setActive({ ...active, modelUrl: p.url, model_r2_key: p.url })}
                className={`rounded border px-2 py-1 text-[11px] ${
                  modelSrc === p.url
                    ? 'border-zinc-500 bg-zinc-800 text-white'
                    : 'border-[#27272A] bg-[#0A0A0B] text-zinc-400'
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>

        {/* Material Color Variants Panel (2-5 swatches) */}
        <div
          className={`space-y-3 rounded-lg border border-[#27272A] bg-[#111113] p-4 lg:block ${
            mobilePane === 'properties' ? 'block' : 'hidden'
          }`}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-zinc-100">Color Variants</h3>
            <span className="text-[11px] text-zinc-500">
              {(active.color_swatches ?? []).length}/5 swatches
            </span>
          </div>

          <div className="space-y-1.5">
            {(active.color_swatches ?? []).map((swatch, idx) => (
              <div
                key={`${swatch.name}-${idx}`}
                className="flex items-center justify-between rounded border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSwatchHex(swatch.hex);
                    applyModelColorSwatch(viewerRef.current, swatch.hex);
                  }}
                  className="flex items-center gap-2 text-left text-zinc-200 hover:text-white"
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-white/20"
                    style={{ backgroundColor: swatch.hex }}
                  />
                  <span>{swatch.name}</span>
                  <span className="font-mono text-[10px] text-zinc-500">{swatch.hex}</span>
                </button>
                {(active.color_swatches ?? []).length > 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      setActive({
                        ...active,
                        color_swatches: (active.color_swatches ?? []).filter((_, i) => i !== idx),
                      })
                    }
                    className="text-zinc-500 hover:text-rose-400"
                    aria-label="Remove color swatch"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {(active.color_swatches ?? []).length < 5 && (
            <div className="flex items-center gap-1.5 pt-1">
              <input
                type="color"
                value={newSwatchHex}
                onChange={(e) => setNewSwatchHex(e.target.value)}
                className="h-7 w-8 shrink-0 cursor-pointer rounded border border-[#27272A] bg-[#0A0A0B]"
              />
              <input
                type="text"
                value={newSwatchName}
                onChange={(e) => setNewSwatchName(e.target.value)}
                placeholder="Finish name"
                className="min-w-0 flex-1 rounded-md border border-[#27272A] bg-[#0A0A0B] px-2 py-1 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => {
                  const swatch: ColorSwatch3D = {
                    name: newSwatchName.trim() || 'Variant',
                    hex: newSwatchHex,
                  };
                  setActive({
                    ...active,
                    color_swatches: [...(active.color_swatches ?? []), swatch],
                  });
                  setSelectedSwatchHex(swatch.hex);
                  applyModelColorSwatch(viewerRef.current, swatch.hex);
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
              >
                <Plus className="h-3 w-3" />
                Add
              </button>
            </div>
          )}
        </div>

        {/* Click-to-Pin Surface Hotspots */}
        <div
          className={`space-y-3 rounded-lg border border-[#27272A] bg-[#111113] p-4 lg:block ${
            mobilePane === 'list' ? 'block' : 'hidden'
          }`}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-zinc-100">Surface Hotspots</h3>
            <span className="text-[11px] text-zinc-500">
              {(active.hotspots ?? []).length} pins
            </span>
          </div>

          <input
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Pin label (e.g. Material)"
            className="w-full rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-white"
          />
          <input
            type="text"
            value={newDetail}
            onChange={(e) => setNewDetail(e.target.value)}
            placeholder="Specification details"
            className="w-full rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-white"
          />
          <button
            type="button"
            onClick={() => setPlacingHotspot((v) => !v)}
            className={`inline-flex w-full items-center justify-center gap-1.5 rounded-md py-2 text-xs font-medium transition ${
              placingHotspot
                ? 'bg-emerald-600 text-white'
                : 'border border-[#27272A] bg-zinc-100 text-zinc-950 hover:bg-white'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            {placingHotspot ? 'Click 3D Model Surface Now...' : 'Click Model to Place Pin'}
          </button>

          {(active.hotspots ?? []).length > 0 && (
            <div className="space-y-1.5 border-t border-[#27272A] pt-2.5">
              {(active.hotspots ?? []).map((hs, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs"
                >
                  <span className="truncate text-zinc-200">{hs.label}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setActive({
                        ...active,
                        hotspots: active.hotspots.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-zinc-500 hover:text-rose-400"
                    aria-label="Delete pin"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
