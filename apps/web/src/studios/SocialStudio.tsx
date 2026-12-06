import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import JSZip from 'jszip';
import { jsPDF } from 'jspdf';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  Code2,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Layers,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { api, ApiError } from '../api/client';
import { FloatingMenu } from '../components/FloatingPopover';
import { MobilePaneTabs, type StudioPane } from '../components/MobilePaneTabs';
import { useToast } from '../components/ToastProvider';
import { useStudioStore } from '../store/studioStore';
import { parseCsvRows } from '../utils/csv';
import type {
  BrandKit,
  SocialAspectRatio,
  SocialSlide,
  SocialTemplateVariant,
} from '../types/showcraft';

interface SocialStudioProps {
  brandKit: BrandKit;
  onOpenEmbed?: (id: string) => void;
}

const ASPECT_OPTIONS: Array<{ id: SocialAspectRatio; label: string; w: number; h: number }> = [
  { id: '1080x1350', label: '1080×1350 (Portrait)', w: 1080, h: 1350 },
  { id: '1080x1080', label: '1080×1080 (Square)', w: 1080, h: 1080 },
  { id: '1200x628', label: '1200×628 (Landscape Ad)', w: 1200, h: 628 },
];

const TEMPLATE_OPTIONS: Array<{ id: SocialTemplateVariant; label: string }> = [
  { id: 'editorial_serif', label: 'Editorial Serif' },
  { id: 'clean_saas', label: 'Clean SaaS' },
  { id: 'split_product', label: 'Split Product' },
  { id: 'minimal_quote', label: 'Minimal Quote' },
  { id: 'metric_highlight', label: 'Metric Highlight' },
];

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const srgb = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
}

function contrastRatio(hex1: string, hex2: string): number {
  const l1 = relativeLuminance(hex1);
  const l2 = relativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function resolveAccessibleText(bgHex: string, preferredTextHex: string, autoContrast: boolean): {
  text: string;
  muted: string;
  ratio: number;
} {
  const ratio = contrastRatio(bgHex, preferredTextHex);
  if (!autoContrast || ratio >= 4.5) {
    return {
      text: preferredTextHex,
      muted: relativeLuminance(bgHex) > 0.45 ? '#3F3F46' : '#A1A1AA',
      ratio,
    };
  }
  const lightOption = '#FAFAFA';
  const darkOption = '#09090B';
  const lightRatio = contrastRatio(bgHex, lightOption);
  const darkRatio = contrastRatio(bgHex, darkOption);
  if (lightRatio >= darkRatio) {
    return { text: lightOption, muted: '#A1A1AA', ratio: lightRatio };
  }
  return { text: darkOption, muted: '#3F3F46', ratio: darkRatio };
}

function drawWrappedLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): number {
  const words = text.split(/\s+/);
  let line = '';
  let currentY = y;
  for (let i = 0; i < words.length; i++) {
    const candidate = line + words[i] + ' ';
    if (ctx.measureText(candidate).width > maxWidth && i > 0) {
      ctx.fillText(line.trim(), x, currentY);
      line = words[i] + ' ';
      currentY += lineHeight;
    } else {
      line = candidate;
    }
  }
  if (line.trim()) {
    ctx.fillText(line.trim(), x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

function renderSlideToCanvas(
  canvas: HTMLCanvasElement,
  slide: SocialSlide,
  slideIndex: number,
  totalSlides: number,
  brandKit: BrandKit,
  dims: { w: number; h: number },
  autoContrast: boolean,
  logoImg?: HTMLImageElement | null,
) {
  canvas.width = dims.w;
  canvas.height = dims.h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const { w, h } = dims;
  const isLandscape = w > h;
  const pad = isLandscape ? 56 : 72;

  const bg = brandKit.bgColor || '#0A0A0B';
  const primary = brandKit.primaryColor || '#2563EB';
  const secondary = brandKit.secondaryColor || '#10B981';
  const { text, muted } = resolveAccessibleText(bg, brandKit.textColor || '#FAFAFA', autoContrast);

  const headingFont =
    slide.template === 'editorial_serif'
      ? '"Playfair Display", Georgia, serif'
      : `"${brandKit.headingFont || 'Plus Jakarta Sans'}", system-ui, sans-serif`;
  const bodyFont = `"${brandKit.bodyFont || 'Inter'}", system-ui, sans-serif`;

  // Clean background with subtle studio radial glow
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const { r: pr, g: pg, b: pb } = hexToRgb(primary);
  const glow = ctx.createRadialGradient(w * 0.82, h * 0.14, 10, w * 0.82, h * 0.14, w * 0.65);
  glow.addColorStop(0, `rgba(${pr}, ${pg}, ${pb}, 0.22)`);
  glow.addColorStop(1, `rgba(${pr}, ${pg}, ${pb}, 0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Crisp 1px perimeter border
  ctx.strokeStyle = 'rgba(161, 161, 170, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
    const logoSize = isLandscape ? 34 : 44;
    ctx.drawImage(logoImg, w - pad - logoSize, pad - 4, logoSize, logoSize);
  }

  const brandName = brandKit.websiteUrl
    ? brandKit.websiteUrl.replace(/^https?:\/\//, '').split('/')[0]
    : 'LuvioIQ';

  // Eyebrow / Badge
  ctx.fillStyle = secondary;
  ctx.font = `600 ${isLandscape ? 18 : 22}px ${bodyFont}`;
  ctx.fillText(slide.badge.toUpperCase(), pad, pad + 26);

  if (slide.template === 'split_product') {
    const splitX = Math.round(w * 0.56);
    ctx.fillStyle = primary;
    ctx.fillRect(splitX, 24, w - splitX - 24, h - 48);

    const rightContrast = resolveAccessibleText(primary, '#FFFFFF', true);
    ctx.fillStyle = rightContrast.text;
    ctx.font = `700 ${isLandscape ? 64 : 84}px ${headingFont}`;
    ctx.fillText(slide.metricValue, splitX + 44, h * 0.46);
    ctx.font = `500 24px ${bodyFont}`;
    drawWrappedLines(ctx, slide.metricLabel, splitX + 44, h * 0.46 + 44, w - splitX - 96, 34);

    const leftMaxW = splitX - pad - 40;
    ctx.fillStyle = text;
    ctx.font = `700 ${isLandscape ? 40 : 54}px ${headingFont}`;
    const afterH = drawWrappedLines(ctx, slide.headline, pad, pad + 96, leftMaxW, isLandscape ? 50 : 66);

    ctx.fillStyle = muted;
    ctx.font = `400 ${isLandscape ? 22 : 26}px ${bodyFont}`;
    drawWrappedLines(ctx, slide.body, pad, afterH + 20, leftMaxW, 38);
  } else if (slide.template === 'metric_highlight') {
    ctx.fillStyle = primary;
    ctx.font = `800 ${isLandscape ? 112 : 148}px ${headingFont}`;
    ctx.fillText(slide.metricValue, pad, pad + (isLandscape ? 150 : 210));

    ctx.fillStyle = text;
    ctx.font = `700 ${isLandscape ? 38 : 52}px ${headingFont}`;
    const afterH = drawWrappedLines(
      ctx,
      slide.headline,
      pad,
      pad + (isLandscape ? 220 : 300),
      w - pad * 2,
      isLandscape ? 48 : 64,
    );

    ctx.fillStyle = muted;
    ctx.font = `400 ${isLandscape ? 22 : 28}px ${bodyFont}`;
    drawWrappedLines(ctx, slide.body, pad, afterH + 22, w - pad * 2, 40);
  } else if (slide.template === 'minimal_quote') {
    ctx.fillStyle = primary;
    ctx.fillRect(pad, pad + 64, 56, 4);

    ctx.fillStyle = text;
    ctx.font = `600 ${isLandscape ? 38 : 52}px ${headingFont}`;
    const afterH = drawWrappedLines(
      ctx,
      slide.headline,
      pad,
      pad + 140,
      w - pad * 2,
      isLandscape ? 50 : 68,
    );

    ctx.fillStyle = muted;
    ctx.font = `500 ${isLandscape ? 22 : 28}px ${bodyFont}`;
    drawWrappedLines(ctx, slide.body, pad, afterH + 34, w - pad * 2, 40);
  } else {
    // Editorial Serif & Clean SaaS
    const headlineSize = isLandscape ? 46 : slide.template === 'editorial_serif' ? 62 : 58;
    const lineHeight = Math.round(headlineSize * 1.18);
    ctx.fillStyle = text;
    ctx.font = `${slide.template === 'editorial_serif' ? '600' : '700'} ${headlineSize}px ${headingFont}`;
    const afterH = drawWrappedLines(ctx, slide.headline, pad, pad + 115, w - pad * 2, lineHeight);

    ctx.fillStyle = muted;
    ctx.font = `400 ${isLandscape ? 23 : 28}px ${bodyFont}`;
    const afterBody = drawWrappedLines(ctx, slide.body, pad, afterH + 24, w - pad * 2, 40);

    // Subtle CTA pill
    if (slide.ctaText) {
      ctx.font = `600 22px ${bodyFont}`;
      const btnW = ctx.measureText(slide.ctaText).width + 48;
      const btnY = Math.min(h - pad - 120, afterBody + 32);
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.roundRect(pad, btnY, btnW, 50, 8);
      ctx.fill();
      const ctaContrast = resolveAccessibleText(primary, '#FFFFFF', true);
      ctx.fillStyle = ctaContrast.text;
      ctx.fillText(slide.ctaText, pad + 24, btnY + 32);
    }
  }

  // Footer
  ctx.fillStyle = muted;
  ctx.font = `500 20px ${bodyFont}`;
  ctx.fillText(brandName, pad, h - pad);

  const counter = `${String(slideIndex + 1).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`;
  const cw = ctx.measureText(counter).width;
  ctx.fillText(counter, w - pad - cw, h - pad);
}

export default function SocialStudio({ brandKit, onOpenEmbed }: SocialStudioProps) {
  const { notify } = useToast();
  const qc = useQueryClient();
  const [mobilePane, setMobilePane] = useState<StudioPane>('canvas');
  const [savingDeck, setSavingDeck] = useState(false);
  const {
    activeWorkspaceId,
    socialSlides,
    activeSocialDeckId,
    activeSocialDeckTitle,
    activeSocialSlideIndex,
    socialAspectRatio,
    autoContrast,
    setActiveSocialSlideIndex,
    setSocialAspectRatio,
    setAutoContrast,
    loadSocialDeck,
    updateSocialSlide,
    addSocialSlide,
    deleteSocialSlide,
  } = useStudioStore();

  const { data: savedDecks = [] } = useQuery({
    queryKey: ['social-decks', activeWorkspaceId],
    queryFn: api.listSocialDecks,
  });

  useEffect(() => {
    if (savedDecks.length > 0 && (!activeSocialDeckId || !savedDecks.some((d) => d.id === activeSocialDeckId))) {
      const first = savedDecks[0];
      if (first.slides && first.slides.length > 0) {
        loadSocialDeck(first.id, first.title, first.aspectRatio || '1080x1350', first.slides);
      }
    }
  }, [savedDecks, activeSocialDeckId, loadSocialDeck]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const logoImgRef = useRef<HTMLImageElement | null>(null);
  const [logoTick, setLogoTick] = useState(0);
  const [exporting, setExporting] = useState<'idle' | 'zip' | 'pdf'>('idle');
  const [showBatchModal, setShowBatchModal] = useState(false);

  useEffect(() => {
    if (!brandKit.logoUrl) {
      logoImgRef.current = null;
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      logoImgRef.current = img;
      setLogoTick((n) => n + 1);
    };
    img.onerror = () => {
      logoImgRef.current = null;
    };
    img.src = brandKit.logoUrl;
  }, [brandKit.logoUrl]);
  const [batchGenerating, setBatchGenerating] = useState(false);
  const [batchCsvText, setBatchCsvText] = useState(
    'eyebrow,headline,body,metric\n' +
      'Q1 Growth,Cut onboarding time in half,Automated workflows save teams hours every sprint.,2.4x faster\n' +
      'Enterprise Ready,Built-in SSO and workspace roles,Provision global teams with unified brand governance.,99.99% SLA\n' +
      'Customer Proof,Ship branded visuals in minutes,Generate multi-channel creatives from one Brand Kit.,+38% CTR',
  );

  const activeSlide = socialSlides[activeSocialSlideIndex] ?? socialSlides[0];
  const dims = ASPECT_OPTIONS.find((a) => a.id === socialAspectRatio) ?? ASPECT_OPTIONS[0];
  const contrastCheck = resolveAccessibleText(
    brandKit.bgColor,
    brandKit.textColor,
    autoContrast,
  );

  useEffect(() => {
    if (!canvasRef.current || !activeSlide) return;
    renderSlideToCanvas(
      canvasRef.current,
      activeSlide,
      activeSocialSlideIndex,
      socialSlides.length,
      brandKit,
      dims,
      autoContrast,
      logoImgRef.current,
    );
  }, [activeSlide, activeSocialSlideIndex, autoContrast, brandKit, dims, socialSlides.length, logoTick]);

  const handleMoveSlide = (idx: number, delta: -1 | 1) => {
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= socialSlides.length) return;
    const copy = [...socialSlides];
    const [item] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, item);
    loadSocialDeck(activeSocialDeckId, activeSocialDeckTitle, socialAspectRatio, copy);
    setActiveSocialSlideIndex(nextIdx);
  };

  const handleDuplicateSlide = (idx: number) => {
    const src = socialSlides[idx];
    if (!src) return;
    const clone: SocialSlide = { ...src, id: `sl-${Date.now()}` };
    const copy = [...socialSlides];
    copy.splice(idx + 1, 0, clone);
    loadSocialDeck(activeSocialDeckId, activeSocialDeckTitle, socialAspectRatio, copy);
    setActiveSocialSlideIndex(idx + 1);
  };

  const handleDeleteSavedDeck = async () => {
    if (!activeSocialDeckId) return;
    try {
      await api.deleteSocialDeck(activeSocialDeckId);
      void qc.invalidateQueries({ queryKey: ['social-decks', activeWorkspaceId] });
      void qc.invalidateQueries({ queryKey: ['billing-usage'] });
      loadSocialDeck(null, 'Untitled Carousel', socialAspectRatio, socialSlides);
      notify('Social deck deleted');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Unable to delete deck', 'error');
    }
  };

  const handleExportSinglePng = () => {
    if (!canvasRef.current) return;
    canvasRef.current.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `luvioiq-slide-${String(activeSocialSlideIndex + 1).padStart(2, '0')}.png`;
      a.click();
      URL.revokeObjectURL(url);
      notify('Downloaded slide PNG');
    }, 'image/png');
  };

  const handleBatchCsvFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setBatchCsvText(text);
  };

  const handleBatchGenerateZip = async () => {
    const rows = parseCsvRows(batchCsvText).filter(
      (r) => (r.headline || '').trim() || (r.body || '').trim() || (r.metric || '').trim(),
    );
    if (rows.length === 0) {
      notify('Add at least one CSV row with headline, body, or metric', 'error');
      return;
    }

    setBatchGenerating(true);
    try {
      const zip = new JSZip();
      const offscreen = document.createElement('canvas');
      const baseSlide = activeSlide ?? socialSlides[0];

      for (let i = 0; i < rows.length; i += 1) {
        const row = rows[i];
        const rowSlide: SocialSlide = {
          ...baseSlide,
          id: `batch-${i}`,
          badge: row.eyebrow || baseSlide.badge,
          headline: row.headline || baseSlide.headline,
          body: row.body || baseSlide.body,
          metricValue: row.metric || baseSlide.metricValue,
        };
        renderSlideToCanvas(
          offscreen,
          rowSlide,
          i,
          rows.length,
          brandKit,
          dims,
          autoContrast,
        );
        const blob = await new Promise<Blob | null>((resolve) =>
          offscreen.toBlob((b) => resolve(b), 'image/png'),
        );
        if (blob) {
          zip.file(`creative-${String(i + 1).padStart(3, '0')}.png`, blob);
        }
      }

      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = `luvioiq-batch-${socialAspectRatio}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      notify(`Generated ${rows.length} PNG creatives in ZIP`);
      setShowBatchModal(false);
    } catch {
      notify('Batch ZIP generation failed', 'error');
    } finally {
      setBatchGenerating(false);
    }
  };

  const handleExportZip = async () => {
    setExporting('zip');
    try {
      const zip = new JSZip();
      const offscreen = document.createElement('canvas');
      for (let i = 0; i < socialSlides.length; i++) {
        renderSlideToCanvas(
          offscreen,
          socialSlides[i],
          i,
          socialSlides.length,
          brandKit,
          dims,
          autoContrast,
        );
        const blob = await new Promise<Blob | null>((resolve) =>
          offscreen.toBlob((b) => resolve(b), 'image/png'),
        );
        if (blob) {
          zip.file(`slide-${String(i + 1).padStart(2, '0')}.png`, blob);
        }
      }
      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = `luvioiq-social-${socialAspectRatio}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      notify('Exported high-resolution PNG archive');
    } finally {
      setExporting('idle');
    }
  };

  const handleSaveDeck = async () => {
    setSavingDeck(true);
    try {
      const saved = await api.saveSocialDeck({
        id: activeSocialDeckId || undefined,
        title: activeSocialDeckTitle || activeSlide?.headline?.slice(0, 48) || 'Social Deck',
        aspectRatio: socialAspectRatio,
        slides: socialSlides,
      });
      loadSocialDeck(saved.id, saved.title, saved.aspectRatio, saved.slides);
      void qc.invalidateQueries({ queryKey: ['social-decks', activeWorkspaceId] });
      void qc.invalidateQueries({ queryKey: ['billing-usage'] });
      notify('Social deck saved to workspace');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Failed to save deck', 'error');
    } finally {
      setSavingDeck(false);
    }
  };

  const handleExportPdf = async () => {
    setExporting('pdf');
    try {
      const orientation = dims.w > dims.h ? 'landscape' : 'portrait';
      const pdf = new jsPDF({
        orientation,
        unit: 'px',
        format: [dims.w, dims.h],
      });
      const offscreen = document.createElement('canvas');
      for (let i = 0; i < socialSlides.length; i++) {
        renderSlideToCanvas(
          offscreen,
          socialSlides[i],
          i,
          socialSlides.length,
          brandKit,
          dims,
          autoContrast,
        );
        const dataUrl = offscreen.toDataURL('image/png');
        if (i > 0) {
          pdf.addPage([dims.w, dims.h], orientation);
        }
        pdf.addImage(dataUrl, 'PNG', 0, 0, dims.w, dims.h);
      }
      pdf.save(`luvioiq-carousel-${socialAspectRatio}.pdf`);
      notify('Exported multi-page PDF');
    } finally {
      setExporting('idle');
    }
  };

  return (
    <div>
      <MobilePaneTabs
        activePane={mobilePane}
        onChange={setMobilePane}
        listLabel="Slides"
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left Pane: Saved Decks, Slides & Enterprise Templates */}
      <aside
        className={`space-y-4 rounded-lg border border-[#27272A] bg-[#111113] p-4 lg:col-span-3 lg:block ${
          mobilePane === 'list' ? 'block' : 'hidden'
        }`}
      >
        <div className="space-y-2 border-b border-[#27272A] pb-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-zinc-400">Saved Decks ({savedDecks.length})</span>
            <button
              type="button"
              onClick={() =>
                loadSocialDeck(null, 'Untitled Carousel', socialAspectRatio, [
                  {
                    id: `sl-${Date.now()}`,
                    template: 'clean_saas',
                    badge: 'NEW DECK',
                    headline: 'Turn proof into measurable pipeline growth',
                    body: 'Customize this slide and save to your workspace library.',
                    metricValue: '+42%',
                    metricLabel: 'Conversion lift',
                    ctaText: 'Learn more',
                  },
                ])
              }
              className="text-[11px] font-medium text-indigo-400 hover:text-indigo-300"
            >
              + New Deck
            </button>
          </div>
          {savedDecks.length > 0 && (
            <select
              value={activeSocialDeckId ?? ''}
              onChange={(e) => {
                const chosen = savedDecks.find((d) => d.id === e.target.value);
                if (chosen) {
                  loadSocialDeck(chosen.id, chosen.title, chosen.aspectRatio, chosen.slides);
                }
              }}
              className="w-full rounded border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none"
            >
              {!activeSocialDeckId && <option value="">Unsaved draft</option>}
              {savedDecks.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title} ({d.slides.length} slides)
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center justify-between border-b border-[#27272A] pb-2.5">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-100">
            <Layers className="h-3.5 w-3.5 text-zinc-400" />
            Slides ({socialSlides.length})
          </span>
          <button
            type="button"
            onClick={() => addSocialSlide(activeSlide?.template)}
            className="inline-flex items-center gap-1 rounded border border-[#27272A] bg-[#0A0A0B] px-2 py-1 text-[11px] font-medium text-zinc-200 hover:border-zinc-500"
          >
            <Plus className="h-3 w-3" />
            Add
          </button>
        </div>

        <div className="space-y-1.5">
          {socialSlides.map((slide, idx) => (
            <div
              key={slide.id}
              className={`group flex items-center justify-between rounded-md border px-2.5 py-2 text-xs transition ${
                idx === activeSocialSlideIndex
                  ? 'border-zinc-500 bg-zinc-800/80 text-white'
                  : 'border-[#27272A] bg-[#0A0A0B] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveSocialSlideIndex(idx)}
                className="min-w-0 flex-1 text-left"
              >
                <div className="truncate font-medium">
                  {idx + 1}. {slide.headline}
                </div>
                <div className="truncate text-[10px] text-zinc-500">
                  {TEMPLATE_OPTIONS.find((t) => t.id === slide.template)?.label}
                </div>
              </button>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => handleMoveSlide(idx, -1)}
                  className="rounded p-1 text-zinc-500 opacity-0 hover:text-white disabled:opacity-20 group-hover:opacity-100"
                  aria-label="Move slide up"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  disabled={idx === socialSlides.length - 1}
                  onClick={() => handleMoveSlide(idx, 1)}
                  className="rounded p-1 text-zinc-500 opacity-0 hover:text-white disabled:opacity-20 group-hover:opacity-100"
                  aria-label="Move slide down"
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicateSlide(idx)}
                  className="rounded p-1 text-zinc-500 opacity-0 hover:text-white group-hover:opacity-100"
                  aria-label="Duplicate slide"
                >
                  <Copy className="h-3 w-3" />
                </button>
                {socialSlides.length > 1 && (
                  <button
                    type="button"
                    onClick={() => deleteSocialSlide(idx)}
                    className="rounded p-1 text-zinc-500 opacity-0 hover:text-rose-400 group-hover:opacity-100"
                    aria-label="Delete slide"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-[#27272A] pt-3">
          <div className="mb-2 text-[11px] font-medium text-zinc-400">Layout Templates</div>
          <div className="grid grid-cols-1 gap-1.5">
            {TEMPLATE_OPTIONS.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => updateSocialSlide(activeSocialSlideIndex, { template: tpl.id })}
                className={`flex items-center justify-between rounded-md border px-2.5 py-1.5 text-xs ${
                  activeSlide?.template === tpl.id
                    ? 'border-zinc-500 bg-zinc-800 text-white'
                    : 'border-[#27272A] bg-[#0A0A0B] text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <span>{tpl.label}</span>
                {activeSlide?.template === tpl.id && <Check className="h-3.5 w-3.5" />}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Center Pane: Live Canvas & Export Controls */}
      <section
        className={`flex-col rounded-lg border border-[#27272A] bg-[#111113] p-4 lg:col-span-6 lg:flex ${
          mobilePane === 'canvas' ? 'flex' : 'hidden'
        }`}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#27272A] pb-3">
          <div className="flex flex-wrap items-center gap-1">
            {ASPECT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSocialAspectRatio(opt.id)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                  socialAspectRatio === opt.id
                    ? 'border-zinc-500 bg-zinc-800 text-white'
                    : 'border-[#27272A] bg-[#0A0A0B] text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowBatchModal(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Batch Generate
            </button>
            {activeSocialDeckId && (
              <button
                type="button"
                onClick={() => void handleDeleteSavedDeck()}
                className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-300 hover:bg-rose-500/20"
                aria-label="Delete saved deck"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={handleSaveDeck}
              disabled={savingDeck}
              className="rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500 disabled:opacity-50"
            >
              {savingDeck ? 'Saving...' : 'Save'}
            </button>
            {onOpenEmbed && activeSocialDeckId && (
              <button
                type="button"
                onClick={() => onOpenEmbed(activeSocialDeckId)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
              >
                <Code2 className="h-3.5 w-3.5" />
                Embed Deck
              </button>
            )}
            <div className="w-36">
            <FloatingMenu
              placement="bottom-end"
              trigger={() => (
                <button
                  type="button"
                  disabled={exporting !== 'idle'}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-white"
                  style={{ backgroundColor: brandKit.primaryColor }}
                >
                  <Download className="h-3.5 w-3.5" />
                  {exporting === 'idle' ? 'Export Deck' : `Exporting ${exporting.toUpperCase()}...`}
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
              )}
            >
              {({ close }) => (
                <div className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      handleExportSinglePng();
                    }}
                    className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-xs text-zinc-200 hover:bg-zinc-800"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    Current Slide (.png)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      void handleExportZip();
                    }}
                    className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-xs text-zinc-200 hover:bg-zinc-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    High-Res PNGs (.zip)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      void handleExportPdf();
                    }}
                    className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-xs text-zinc-200 hover:bg-zinc-800"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Multi-Page PDF
                  </button>
                </div>
              )}
            </FloatingMenu>
            </div>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center rounded-md border border-[#27272A] bg-[#0A0A0B] p-4">
          <canvas
            ref={canvasRef}
            className="max-h-[520px] max-w-full rounded border border-[#27272A] object-contain"
          />
        </div>
      </section>

      {/* Right Pane: Slide Properties & Brand Sync */}
      <aside
        className={`space-y-4 rounded-lg border border-[#27272A] bg-[#111113] p-4 lg:col-span-3 lg:block ${
          mobilePane === 'properties' ? 'block' : 'hidden'
        }`}
      >
        <div className="border-b border-[#27272A] pb-2.5">
          <h3 className="text-xs font-semibold text-zinc-100">Slide Properties</h3>
        </div>

        {activeSlide && (
          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-medium text-zinc-400">Eyebrow</label>
              <input
                type="text"
                value={activeSlide.badge}
                onChange={(e) =>
                  updateSocialSlide(activeSocialSlideIndex, { badge: e.target.value })
                }
                className="mt-1 w-full rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-400">Headline</label>
              <textarea
                rows={3}
                value={activeSlide.headline}
                onChange={(e) =>
                  updateSocialSlide(activeSocialSlideIndex, { headline: e.target.value })
                }
                className="mt-1 w-full rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-400">Body Copy</label>
              <textarea
                rows={3}
                value={activeSlide.body}
                onChange={(e) =>
                  updateSocialSlide(activeSocialSlideIndex, { body: e.target.value })
                }
                className="mt-1 w-full rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-zinc-400">Metric</label>
                <input
                  type="text"
                  value={activeSlide.metricValue}
                  onChange={(e) =>
                    updateSocialSlide(activeSocialSlideIndex, { metricValue: e.target.value })
                  }
                  className="mt-1 w-full rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-zinc-400">Label</label>
                <input
                  type="text"
                  value={activeSlide.metricLabel}
                  onChange={(e) =>
                    updateSocialSlide(activeSocialSlideIndex, { metricLabel: e.target.value })
                  }
                  className="mt-1 w-full rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-400">CTA Label</label>
              <input
                type="text"
                value={activeSlide.ctaText}
                onChange={(e) =>
                  updateSocialSlide(activeSocialSlideIndex, { ctaText: e.target.value })
                }
                className="mt-1 w-full rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none"
              />
            </div>
          </div>
        )}

        <div className="space-y-2.5 border-t border-[#27272A] pt-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-zinc-300">Auto-Contrast Safety</span>
            <input
              type="checkbox"
              checked={autoContrast}
              onChange={(e) => setAutoContrast(e.target.checked)}
              className="h-4 w-4 accent-zinc-200"
            />
          </div>
          <div className="rounded-md border border-[#27272A] bg-[#0A0A0B] p-2.5 text-[11px] text-zinc-400">
            Active contrast ratio:{' '}
            <span className="font-mono font-medium text-zinc-200">
              {contrastCheck.ratio.toFixed(1)}:1
            </span>
          </div>
        </div>
      </aside>
      </div>

      {showBatchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-lg border border-[#27272A] bg-[#111113] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#27272A] pb-3">
              <div>
                <h3 className="text-sm font-semibold text-white">Batch Generate Creatives</h3>
                <p className="mt-0.5 text-[11px] text-zinc-400">
                  Render every CSV row using the active Brand Kit &{' '}
                  <span className="text-zinc-200">
                    {TEMPLATE_OPTIONS.find((t) => t.id === activeSlide?.template)?.label}
                  </span>{' '}
                  template ({socialAspectRatio}).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBatchModal(false)}
                className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                aria-label="Close batch generator modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-zinc-400">
                  Columns: <code className="text-zinc-200">eyebrow, headline, body, metric</code>
                </span>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:border-zinc-500">
                  <Upload className="h-3 w-3" />
                  Upload .csv
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleBatchCsvFile}
                    className="hidden"
                  />
                </label>
              </div>

              <textarea
                rows={7}
                value={batchCsvText}
                onChange={(e) => setBatchCsvText(e.target.value)}
                className="w-full rounded-md border border-[#27272A] bg-[#0A0A0B] p-3 font-mono text-[11px] text-zinc-100 focus:border-zinc-500 focus:outline-none"
              />

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-zinc-400">
                  {parseCsvRows(batchCsvText).length} rows detected
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBatchModal(false)}
                    className="rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-1.5 text-xs font-medium text-zinc-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleBatchGenerateZip}
                    disabled={batchGenerating}
                    className="inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                    style={{ backgroundColor: brandKit.primaryColor }}
                  >
                    <Download className="h-3.5 w-3.5" />
                    {batchGenerating ? 'Rendering PNGs...' : 'Generate & Download ZIP'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
