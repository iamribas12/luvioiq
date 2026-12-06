import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  autoUpdate,
  flip,
  offset,
  shift,
  useFloating,
} from '@floating-ui/react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { api, ApiError } from '../api/client';
import { MobilePaneTabs, type StudioPane } from '../components/MobilePaneTabs';
import { StudioSkeleton } from '../components/Skeleton';
import { useToast } from '../components/ToastProvider';
import { useStudioStore } from '../store/studioStore';
import { exportProductTourGif } from '../utils/tourGifExport';
import type {
  BlurRegion,
  BrandKit,
  ProductTour,
  TourFrameStyle,
  TourStep,
} from '../types/showcraft';

interface ProductTourStudioProps {
  brandKit: BrandKit;
  onOpenEmbed: (slug: string) => void;
}

const FRAME_STYLES: Array<{ id: TourFrameStyle; label: string }> = [
  { id: 'browser', label: 'Browser' },
  { id: 'mobile', label: 'Mobile' },
  { id: 'frameless', label: 'Frameless' },
  { id: 'checklist', label: 'Checklist' },
];

type CanvasMode = 'edit' | 'blur' | 'preview';

interface BlurDraft {
  startX: number;
  startY: number;
  currX: number;
  currY: number;
}

export default function ProductTourStudio({
  brandKit,
  onOpenEmbed,
}: ProductTourStudioProps) {
  const { notify } = useToast();
  const [mobilePane, setMobilePane] = useState<StudioPane>('canvas');
  const qc = useQueryClient();
  const activeWorkspaceId = useStudioStore((s) => s.activeWorkspaceId);
  const { data: tours = [], isLoading: isLoadingTours } = useQuery({
    queryKey: ['tours', activeWorkspaceId],
    queryFn: api.listTours,
  });

  const [activeTour, setActiveTour] = useState<ProductTour | null>(null);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [canvasMode, setCanvasMode] = useState<CanvasMode>('edit');
  const [blurDraft, setBlurDraft] = useState<BlurDraft | null>(null);
  const [exportingGif, setExportingGif] = useState(false);
  const canvasFrameRef = useRef<HTMLDivElement | null>(null);
  const [saveMessage, setSaveMessage] = useState('');
  const [localImages, setLocalImages] = useState<Record<string, string>>({});

  useEffect(() => {
    setActiveTour(null);
    setActiveStepIdx(0);
  }, [activeWorkspaceId]);

  useEffect(() => {
    if (activeTour) return;
    if (tours.length > 0) {
      setActiveTour(tours[0]);
      return;
    }
    if (!isLoadingTours) {
      setActiveTour({
        id: `tour-draft-${Date.now()}`,
        workspaceId: activeWorkspaceId,
        title: 'Product Onboarding Tour',
        slug: `product-tour-${Math.random().toString(36).slice(2, 7)}`,
        frame_style: 'browser',
        steps: [
          {
            id: 'step-1',
            image_r2_key: '',
            x_percent: 48,
            y_percent: 38,
            zoom_scale: 1.25,
            title: 'Connect your workspace',
            description: 'Click anywhere on the canvas to place a hotspot or switch to Blur Sensitive Data to redact fields.',
            cta_text: 'Next Step',
            cta_url: '',
            blur_regions: [],
          },
        ],
        createdAt: new Date().toISOString(),
      });
    }
  }, [tours, isLoadingTours, activeTour, activeWorkspaceId]);

  const saveMutation = useMutation({
    mutationFn: (tour: ProductTour) =>
      tours.some((t) => t.id === tour.id)
        ? api.updateTour(tour.id, tour)
        : api.createTour(tour),
    onSuccess: (saved) => {
      setActiveTour(saved);
      void qc.invalidateQueries({ queryKey: ['tours', activeWorkspaceId] });
      void qc.invalidateQueries({ queryKey: ['billing-usage'] });
      setSaveMessage('Saved');
      notify('Product tour saved');
      setTimeout(() => setSaveMessage(''), 1800);
    },
    onError: (err) => {
      notify(err instanceof ApiError ? err.message : 'Failed to save product tour', 'error');
    },
  });

  const deleteTourMutation = useMutation({
    mutationFn: (id: string) => api.deleteTour(id),
    onSuccess: (_res, id) => {
      void qc.invalidateQueries({ queryKey: ['tours', activeWorkspaceId] });
      void qc.invalidateQueries({ queryKey: ['billing-usage'] });
      if (activeTour?.id === id) setActiveTour(null);
      notify('Product tour deleted');
    },
    onError: (err) => {
      notify(err instanceof ApiError ? err.message : 'Failed to delete product tour', 'error');
    },
  });

  const handleCaptureScreenStep = async () => {
    if (!activeTour || !activeStep || !navigator.mediaDevices?.getDisplayMedia) {
      notify('Screen capture requires a modern desktop browser', 'error');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const video = document.createElement('video');
      video.srcObject = stream;
      await video.play();
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
      stream.getTracks().forEach((t) => t.stop());

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png'),
      );
      if (!blob) return;
      const localUrl = URL.createObjectURL(blob);
      setLocalImages((prev) => ({ ...prev, [activeStep.id]: localUrl }));
      try {
        const uploaded = await api.uploadFile(blob, 'product_tour', `capture-${Date.now()}.png`);
        updateStep({ image_r2_key: uploaded.objectKey, imageUrl: uploaded.publicUrl });
      } catch {
        // Retain local snapshot URL cleanly if storage upload is skipped
      }
      notify('Screen snapshot added to current tour step');
    } catch {
      notify('Screen capture cancelled', 'error');
    }
  };

  const steps = activeTour?.steps ?? [];
  const activeStep = steps[activeStepIdx] ?? steps[0];

  // @floating-ui/react tooltip positioning so popovers never clip off-screen
  const { refs, floatingStyles } = useFloating({
    open: Boolean(activeStep),
    placement: 'bottom',
    whileElementsMounted: autoUpdate,
    middleware: [offset(10), flip({ padding: 12 }), shift({ padding: 12 })],
  });

  const updateStep = (patch: Partial<TourStep>) => {
    if (!activeTour || !activeStep) return;
    setActiveTour({
      ...activeTour,
      steps: activeTour.steps.map((s, i) =>
        i === activeStepIdx ? { ...s, ...patch } : s,
      ),
    });
  };

  const handleAddStep = () => {
    if (!activeTour) return;
    const nextStep: TourStep = {
      id: `step-${Date.now()}`,
      image_r2_key: activeStep?.image_r2_key || '',
      imageUrl: activeStep?.imageUrl,
      x_percent: 50,
      y_percent: 50,
      zoom_scale: 1.25,
      title: `Step ${activeTour.steps.length + 1}`,
      description: 'Describe what happens here.',
      cta_text: 'Continue',
      cta_url: '#',
    };
    setActiveTour({
      ...activeTour,
      steps: [...activeTour.steps, nextStep],
    });
    setActiveStepIdx(activeTour.steps.length);
  };

  const handleDeleteStep = (idx: number) => {
    if (!activeTour || activeTour.steps.length <= 1) return;
    const nextSteps = activeTour.steps.filter((_, i) => i !== idx);
    setActiveTour({ ...activeTour, steps: nextSteps });
    setActiveStepIdx(Math.min(activeStepIdx, nextSteps.length - 1));
  };

  const handleMoveStep = (idx: number, delta: -1 | 1) => {
    if (!activeTour) return;
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= activeTour.steps.length) return;
    const nextSteps = [...activeTour.steps];
    const [moved] = nextSteps.splice(idx, 1);
    nextSteps.splice(targetIdx, 0, moved);
    setActiveTour({ ...activeTour, steps: nextSteps });
    setActiveStepIdx(targetIdx);
  };

  const handleDuplicateStep = (idx: number) => {
    if (!activeTour) return;
    const src = activeTour.steps[idx];
    if (!src) return;
    const clone = {
      ...src,
      id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: `${src.title} (Copy)`,
      blur_regions: src.blur_regions ? src.blur_regions.map((b) => ({ ...b })) : [],
    };
    const nextSteps = [...activeTour.steps];
    nextSteps.splice(idx + 1, 0, clone);
    setActiveTour({ ...activeTour, steps: nextSteps });
    setActiveStepIdx(idx + 1);
  };

  const handleScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeStep) return;
    const localUrl = URL.createObjectURL(file);
    setLocalImages((prev) => ({ ...prev, [activeStep.id]: localUrl }));
    try {
      const uploaded = await api.uploadFile(file, 'product_tour');
      updateStep({
        image_r2_key: uploaded.objectKey,
        imageUrl: uploaded.publicUrl,
      });
      notify('Screenshot uploaded');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Screenshot upload failed', 'error');
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (canvasMode !== 'edit' || !activeStep) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10;
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10;
    updateStep({
      x_percent: Math.max(4, Math.min(96, x)),
      y_percent: Math.max(4, Math.min(96, y)),
    });
  };

  const toCanvasPercent = (clientX: number, clientY: number) => {
    const el = canvasFrameRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
    return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
  };

  const handleBlurPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (canvasMode !== 'blur' || !activeStep) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toCanvasPercent(e.clientX, e.clientY);
    setBlurDraft({ startX: pt.x, startY: pt.y, currX: pt.x, currY: pt.y });
  };

  const handleBlurPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!blurDraft) return;
    const pt = toCanvasPercent(e.clientX, e.clientY);
    setBlurDraft((prev) => (prev ? { ...prev, currX: pt.x, currY: pt.y } : null));
  };

  const handleBlurPointerUp = () => {
    if (!blurDraft || !activeStep) return;
    const x_percent = Math.round(Math.min(blurDraft.startX, blurDraft.currX) * 10) / 10;
    const y_percent = Math.round(Math.min(blurDraft.startY, blurDraft.currY) * 10) / 10;
    const width_percent = Math.round(Math.abs(blurDraft.currX - blurDraft.startX) * 10) / 10;
    const height_percent = Math.round(Math.abs(blurDraft.currY - blurDraft.startY) * 10) / 10;
    setBlurDraft(null);

    if (width_percent < 2 || height_percent < 2) return;
    const nextRegion: BlurRegion = {
      id: `blur-${Date.now()}`,
      x_percent,
      y_percent,
      width_percent,
      height_percent,
    };
    updateStep({ blur_regions: [...(activeStep.blur_regions ?? []), nextRegion] });
    notify('Added privacy blur region');
  };

  const handleExportGif = async () => {
    if (!activeTour || activeTour.steps.length === 0) return;
    setExportingGif(true);
    try {
      await api.trackMonthlyExport('gif');
      const blob = await exportProductTourGif(activeTour, brandKit, localImages);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${activeTour.slug || 'product-tour'}.gif`;
      a.click();
      URL.revokeObjectURL(url);
      void qc.invalidateQueries({ queryKey: ['billing-usage'] });
      notify('Exported animated GIF');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Failed to export GIF', 'error');
    } finally {
      setExportingGif(false);
    }
  };

  const activeImageSrc = activeStep
    ? localImages[activeStep.id] || activeStep.imageUrl || ''
    : '';

  // Compute GPU-accelerated pan & zoom transform centered around the active hotspot
  const zoom =
    canvasMode === 'preview' && activeStep ? Math.max(1, activeStep.zoom_scale || 1) : 1;
  const panX =
    canvasMode === 'preview' && activeStep && zoom > 1
      ? (50 - activeStep.x_percent) * 0.45
      : 0;
  const panY =
    canvasMode === 'preview' && activeStep && zoom > 1
      ? (50 - activeStep.y_percent) * 0.45
      : 0;

  if (!activeTour) {
    return <StudioSkeleton />;
  }

  return (
    <div>
      <MobilePaneTabs
        activePane={mobilePane}
        onChange={setMobilePane}
        listLabel="Steps"
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left Pane: Tour & Step Sequence List */}
      <aside
        className={`space-y-4 rounded-lg border border-[#27272A] bg-[#111113] p-4 lg:col-span-3 lg:block ${
          mobilePane === 'list' ? 'block' : 'hidden'
        }`}
      >
        {tours.length > 0 && (
          <div className="border-b border-[#27272A] pb-2.5">
            <div className="mb-1 flex items-center justify-between">
              <label className="block text-[11px] font-medium text-zinc-400">
                Saved Tours ({tours.length})
              </label>
              {tours.some((t) => t.id === activeTour.id) && (
                <button
                  type="button"
                  disabled={deleteTourMutation.isPending}
                  onClick={() => deleteTourMutation.mutate(activeTour.id)}
                  className="text-[11px] text-rose-400 hover:text-rose-300 disabled:opacity-50"
                >
                  Delete
                </button>
              )}
            </div>
            <select
              value={activeTour.id}
              onChange={(e) => {
                const chosen = tours.find((t) => t.id === e.target.value);
                if (chosen) {
                  setActiveTour(chosen);
                  setActiveStepIdx(0);
                }
              }}
              className="w-full rounded border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none"
            >
              {!tours.some((t) => t.id === activeTour.id) && (
                <option value={activeTour.id}>{activeTour.title} (Unsaved)</option>
              )}
              {tours.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.steps.length} steps)
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex items-center justify-between border-b border-[#27272A] pb-2.5">
          <span className="text-xs font-semibold text-zinc-100">Tour Steps</span>
          <button
            type="button"
            onClick={handleAddStep}
            className="inline-flex items-center gap-1 rounded border border-[#27272A] bg-[#0A0A0B] px-2 py-1 text-[11px] font-medium text-zinc-200 hover:border-zinc-500"
          >
            <Plus className="h-3 w-3" />
            Add Step
          </button>
        </div>

        <div className="space-y-1.5">
          {steps.map((step, idx) => (
            <div
              key={step.id}
              className={`group flex items-center justify-between rounded-md border px-2.5 py-2 text-xs ${
                idx === activeStepIdx
                  ? 'border-zinc-500 bg-zinc-800 text-white'
                  : 'border-[#27272A] bg-[#0A0A0B] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveStepIdx(idx)}
                className="min-w-0 flex-1 text-left"
              >
                <div className="truncate font-medium">
                  {idx + 1}. {step.title}
                </div>
                <div className="font-mono text-[10px] text-zinc-500">
                  {step.x_percent.toFixed(0)}%, {step.y_percent.toFixed(0)}% ·{' '}
                  {step.zoom_scale.toFixed(2)}×
                </div>
              </button>
              <div className="ml-2 flex items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
                <button
                  type="button"
                  onClick={() => handleMoveStep(idx, -1)}
                  disabled={idx === 0}
                  className="rounded p-1 text-zinc-500 hover:text-zinc-200 disabled:opacity-30"
                  aria-label="Move step up"
                  title="Move up"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveStep(idx, 1)}
                  disabled={idx === steps.length - 1}
                  className="rounded p-1 text-zinc-500 hover:text-zinc-200 disabled:opacity-30"
                  aria-label="Move step down"
                  title="Move down"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicateStep(idx)}
                  className="rounded p-1 text-zinc-500 hover:text-indigo-400"
                  aria-label="Duplicate step"
                  title="Duplicate step"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                {steps.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleDeleteStep(idx)}
                    className="rounded p-1 text-zinc-500 hover:text-rose-400"
                    aria-label="Remove step"
                    title="Remove step"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-[#27272A] pt-3">
          <button
            type="button"
            onClick={() =>
              setActiveTour({
                id: crypto.randomUUID(),
                workspaceId: activeTour.workspaceId,
                title: 'New Product Tour',
                slug: `tour-${Date.now().toString(36)}`,
                frame_style: 'browser',
                steps: [
                  {
                    id: `step-${Date.now()}`,
                    image_r2_key: '',
                    x_percent: 35,
                    y_percent: 40,
                    zoom_scale: 1.3,
                    title: 'Welcome',
                    description: 'Click on the screenshot to position this step.',
                    cta_text: 'Next',
                    cta_url: '#',
                  },
                ],
                createdAt: new Date().toISOString(),
              })
            }
            className="w-full rounded-md border border-[#27272A] bg-[#0A0A0B] py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-500"
          >
            + New Tour
          </button>
        </div>
      </aside>

      {/* Center Pane: Interactive Pan & Zoom Canvas */}
      <section
        className={`flex-col rounded-lg border border-[#27272A] bg-[#111113] p-4 lg:col-span-6 lg:flex ${
          mobilePane === 'canvas' ? 'flex' : 'hidden'
        }`}
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#27272A] pb-3">
          <div className="flex flex-wrap items-center gap-1 rounded-md border border-[#27272A] bg-[#0A0A0B] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setCanvasMode('edit')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 ${
                canvasMode === 'edit' ? 'bg-zinc-800 text-white' : 'text-zinc-400'
              }`}
            >
              <Pencil className="h-3 w-3" />
              Hotspot
            </button>
            <button
              type="button"
              onClick={() => setCanvasMode('blur')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 ${
                canvasMode === 'blur' ? 'bg-zinc-800 text-white' : 'text-zinc-400'
              }`}
            >
              <EyeOff className="h-3 w-3" />
              Blur Sensitive Data
            </button>
            <button
              type="button"
              onClick={() => setCanvasMode('preview')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 ${
                canvasMode === 'preview' ? 'bg-zinc-800 text-white' : 'text-zinc-400'
              }`}
            >
              <Eye className="h-3 w-3" />
              Preview Pan/Zoom
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCaptureScreenStep()}
              className="inline-flex items-center gap-1 rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
            >
              <Camera className="h-3.5 w-3.5" />
              Capture Screen
            </button>
            <button
              type="button"
              onClick={handleExportGif}
              disabled={exportingGif || steps.length === 0}
              className="inline-flex items-center gap-1 rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500 disabled:opacity-50"
            >
              <Film className="h-3.5 w-3.5" />
              {exportingGif ? 'Exporting GIF...' : 'Export GIF'}
            </button>
            <button
              type="button"
              onClick={() => saveMutation.mutate(activeTour)}
              disabled={saveMutation.isPending}
              className="inline-flex items-center gap-1 rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
            >
              {saveMessage ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : null}
              {saveMutation.isPending ? 'Saving...' : saveMessage || 'Save Tour'}
            </button>
            <a
              href={`/view/tour/${encodeURIComponent(activeTour.slug)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Share Tour
            </a>

            <button
              type="button"
              onClick={() => onOpenEmbed(activeTour.slug)}
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-white"
              style={{ backgroundColor: brandKit.primaryColor }}
            >
              <Code2 className="h-3.5 w-3.5" />
              Embed
            </button>
          </div>
        </div>

        {/* Frame Wrapper */}
        <div className="flex flex-1 items-center justify-center rounded-md border border-[#27272A] bg-[#0A0A0B] p-4">
          <div
            className={`w-full overflow-hidden rounded-lg border border-[#27272A] bg-[#111113] ${
              activeTour.frame_style === 'mobile' ? 'max-w-[340px]' : 'max-w-full'
            }`}
          >
            {activeTour.frame_style === 'browser' && (
              <div className="flex items-center gap-1.5 border-b border-[#27272A] bg-[#0A0A0B] px-3 py-2">
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
                <span className="ml-2 rounded bg-[#111113] px-2 py-0.5 text-[10px] text-zinc-500">
                  app.yourproduct.com
                </span>
              </div>
            )}

            <div
              ref={canvasFrameRef}
              className={`relative overflow-hidden ${
                activeTour.frame_style === 'mobile' ? 'h-[440px]' : 'h-[390px]'
              } ${
                canvasMode === 'preview'
                  ? 'cursor-default'
                  : canvasMode === 'blur'
                    ? 'cursor-cell select-none touch-none'
                    : 'cursor-crosshair'
              }`}
              onClick={handleCanvasClick}
              onPointerDown={handleBlurPointerDown}
              onPointerMove={handleBlurPointerMove}
              onPointerUp={handleBlurPointerUp}
            >
              {/* Pan & Zoom GPU Layer */}
              <div
                className="relative h-full w-full transition-transform duration-500 ease-out will-change-transform"
                style={{
                  transform: `translate3d(${panX}%, ${panY}%, 0) scale(${zoom})`,
                  transformOrigin: 'center center',
                }}
              >
                {activeImageSrc ? (
                  <img
                    src={activeImageSrc}
                    alt={activeStep?.title || 'Product screenshot'}
                    className="h-full w-full object-cover select-none"
                    draggable={false}
                  />
                ) : (
                  <div className="grid h-full grid-cols-12 gap-3 p-5 select-none">
                    <div className="col-span-3 rounded border border-[#27272A] bg-[#0A0A0B] p-3">
                      <div className="h-2.5 w-16 rounded bg-zinc-700" />
                      <div className="mt-4 space-y-2">
                        <div className="h-6 rounded bg-zinc-800" />
                        <div className="h-6 rounded bg-zinc-800/60" />
                        <div className="h-6 rounded bg-zinc-800/60" />
                      </div>
                    </div>
                    <div className="col-span-9 flex flex-col gap-3">
                      <div className="grid grid-cols-3 gap-2.5">
                        {['$142.8K MRR', '+38.4% NRR', '99.98% Uptime'].map((m) => (
                          <div
                            key={m}
                            className="rounded border border-[#27272A] bg-[#0A0A0B] p-2.5"
                          >
                            <div className="text-[10px] text-zinc-500">Metric</div>
                            <div className="mt-0.5 text-sm font-semibold text-zinc-100">{m}</div>
                          </div>
                        ))}
                      </div>
                      <div className="flex flex-1 items-end gap-2 rounded border border-[#27272A] bg-[#0A0A0B] p-4">
                        {[36, 52, 45, 68, 61, 82, 75, 94].map((h, i) => (
                          <div
                            key={i}
                            className="flex-1 rounded-t"
                            style={{
                              height: `${h}%`,
                              backgroundColor:
                                i === 7 ? brandKit.primaryColor : 'rgba(161,161,170,0.2)',
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Privacy Redaction Blur Regions */}
                {(activeStep?.blur_regions ?? []).map((region) => (
                  <div
                    key={region.id}
                    style={{
                      left: `${region.x_percent}%`,
                      top: `${region.y_percent}%`,
                      width: `${region.width_percent}%`,
                      height: `${region.height_percent}%`,
                      backdropFilter: 'blur(8px)',
                      WebkitBackdropFilter: 'blur(8px)',
                    }}
                    className="pointer-events-none absolute rounded border border-white/15 bg-zinc-950/35"
                  />
                ))}

                {/* Live Blur Drag Selection Box */}
                {blurDraft && (
                  <div
                    style={{
                      left: `${Math.min(blurDraft.startX, blurDraft.currX)}%`,
                      top: `${Math.min(blurDraft.startY, blurDraft.currY)}%`,
                      width: `${Math.abs(blurDraft.currX - blurDraft.startX)}%`,
                      height: `${Math.abs(blurDraft.currY - blurDraft.startY)}%`,
                    }}
                    className="pointer-events-none absolute rounded border border-dashed border-white/60 bg-white/10"
                  />
                )}

                {/* Active Step Hotspot Anchor */}
                {activeStep && (
                  <button
                    ref={refs.setReference}
                    type="button"
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      left: `${activeStep.x_percent}%`,
                      top: `${activeStep.y_percent}%`,
                      backgroundColor: brandKit.primaryColor,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-xs font-semibold text-white shadow-md"
                  >
                    {activeStepIdx + 1}
                  </button>
                )}
              </div>

              {/* @floating-ui/react Step Tooltip */}
              {activeStep && (
                <div
                  ref={refs.setFloating}
                  style={floatingStyles}
                  onClick={(e) => e.stopPropagation()}
                  className="z-20 w-64 rounded-md border border-[#27272A] bg-[#111113] p-3.5 shadow-xl"
                >
                  <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                    Step {activeStepIdx + 1} of {steps.length}
                  </div>
                  <h4 className="mt-1 text-sm font-semibold text-white">{activeStep.title}</h4>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                    {activeStep.description}
                  </p>
                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex gap-1">
                      <button
                        type="button"
                        disabled={activeStepIdx === 0}
                        onClick={() => setActiveStepIdx((i) => Math.max(0, i - 1))}
                        className="rounded border border-[#27272A] p-1 text-zinc-300 disabled:opacity-40"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={activeStepIdx === steps.length - 1}
                        onClick={() =>
                          setActiveStepIdx((i) => Math.min(steps.length - 1, i + 1))
                        }
                        className="rounded border border-[#27272A] p-1 text-zinc-300 disabled:opacity-40"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      {activeStep.cta_url && activeStep.cta_url !== '#' && (
                        <a
                          href={activeStep.cta_url}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1 text-xs font-medium text-zinc-200 hover:border-zinc-500"
                        >
                          {activeStep.cta_text || 'Open Link'}
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setActiveStepIdx((i) => (i + 1) % steps.length)}
                        className="rounded px-2.5 py-1 text-xs font-medium text-white"
                        style={{ backgroundColor: brandKit.primaryColor }}
                      >
                        {activeStep.cta_url && activeStep.cta_url !== '#'
                          ? 'Next'
                          : activeStep.cta_text || 'Next'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {activeTour.frame_style === 'checklist' && (
              <div className="flex flex-wrap gap-1.5 border-t border-[#27272A] bg-[#0A0A0B] p-2.5">
                {steps.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveStepIdx(idx)}
                    className={`rounded border px-2.5 py-1 text-[11px] ${
                      idx === activeStepIdx
                        ? 'border-zinc-500 bg-zinc-800 text-white'
                        : 'border-[#27272A] text-zinc-400'
                    }`}
                  >
                    {idx + 1}. {s.title}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Right Pane: Step Properties & Frame Style */}
      <aside
        className={`space-y-4 rounded-lg border border-[#27272A] bg-[#111113] p-4 lg:col-span-3 lg:block ${
          mobilePane === 'properties' ? 'block' : 'hidden'
        }`}
      >
        <div className="border-b border-[#27272A] pb-2.5">
          <h3 className="text-xs font-semibold text-zinc-100">Tour Properties</h3>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-zinc-400">Tour Title</label>
          <input
            type="text"
            value={activeTour.title}
            onChange={(e) => setActiveTour({ ...activeTour, title: e.target.value })}
            className="mt-1 w-full rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-zinc-100"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-zinc-400">Frame Style</label>
          <div className="mt-1 grid grid-cols-2 gap-1.5">
            {FRAME_STYLES.map((fs) => (
              <button
                key={fs.id}
                type="button"
                onClick={() => setActiveTour({ ...activeTour, frame_style: fs.id })}
                className={`rounded border px-2 py-1.5 text-[11px] font-medium ${
                  activeTour.frame_style === fs.id
                    ? 'border-zinc-500 bg-zinc-800 text-white'
                    : 'border-[#27272A] bg-[#0A0A0B] text-zinc-400'
                }`}
              >
                {fs.label}
              </button>
            ))}
          </div>
        </div>

        {activeStep && (
          <div className="space-y-3 border-t border-[#27272A] pt-3">
            <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-dashed border-[#27272A] bg-[#0A0A0B] py-2 text-xs text-zinc-300 hover:border-zinc-500">
              <Upload className="h-3.5 w-3.5" />
              Upload Step Screenshot
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp"
                onChange={handleScreenshotUpload}
                className="hidden"
              />
            </label>

            <div>
              <label className="block text-[11px] font-medium text-zinc-400">Step Title</label>
              <input
                type="text"
                value={activeStep.title}
                onChange={(e) => updateStep({ title: e.target.value })}
                className="mt-1 w-full rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-zinc-100"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-400">Description</label>
              <textarea
                rows={3}
                value={activeStep.description}
                onChange={(e) => updateStep({ description: e.target.value })}
                className="mt-1 w-full rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-zinc-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-zinc-400">CTA Text</label>
                <input
                  type="text"
                  value={activeStep.cta_text}
                  onChange={(e) => updateStep({ cta_text: e.target.value })}
                  className="mt-1 w-full rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-zinc-400">CTA URL</label>
                <input
                  type="text"
                  value={activeStep.cta_url}
                  onChange={(e) => updateStep({ cta_url: e.target.value })}
                  className="mt-1 w-full rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-zinc-100"
                />
              </div>
            </div>

            <div>
              <label className="flex justify-between text-[11px] font-medium text-zinc-400">
                <span>Zoom Scale</span>
                <span className="font-mono text-zinc-200">
                  {activeStep.zoom_scale.toFixed(2)}×
                </span>
              </label>
              <input
                type="range"
                min={1}
                max={2.2}
                step={0.05}
                value={activeStep.zoom_scale}
                onChange={(e) => updateStep({ zoom_scale: Number(e.target.value) })}
                className="mt-1 w-full accent-zinc-200"
              />
            </div>

            <div className="border-t border-[#27272A] pt-3">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-medium text-zinc-400">
                  Privacy Blur Regions ({(activeStep.blur_regions ?? []).length})
                </label>
                {(activeStep.blur_regions ?? []).length > 0 && (
                  <button
                    type="button"
                    onClick={() => updateStep({ blur_regions: [] })}
                    className="text-[11px] text-zinc-400 hover:text-zinc-200"
                  >
                    Clear All
                  </button>
                )}
              </div>
              {(activeStep.blur_regions ?? []).length === 0 ? (
                <p className="mt-1 text-[11px] text-zinc-500">
                  Switch to <span className="text-zinc-300">Blur Sensitive Data</span> and drag over
                  emails, keys, or revenue figures.
                </p>
              ) : (
                <div className="mt-2 space-y-1.5">
                  {(activeStep.blur_regions ?? []).map((region, rIdx) => (
                    <div
                      key={region.id}
                      className="flex items-center justify-between rounded border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-[11px] text-zinc-300"
                    >
                      <span>
                        Blur #{rIdx + 1} · {Math.round(region.width_percent)}% ×{' '}
                        {Math.round(region.height_percent)}%
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateStep({
                            blur_regions: (activeStep.blur_regions ?? []).filter(
                              (r) => r.id !== region.id,
                            ),
                          })
                        }
                        className="text-zinc-500 hover:text-red-400"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </aside>
      </div>
    </div>
  );
}
