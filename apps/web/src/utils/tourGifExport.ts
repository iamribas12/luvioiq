import { applyPalette, GIFEncoder, quantize } from 'gifenc';
import type { BrandKit, ProductTour } from '../types/showcraft';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawWireframe(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  primaryColor: string,
) {
  ctx.fillStyle = '#111113';
  ctx.fillRect(0, 0, width, height);

  const pad = 20;
  const sidebarW = Math.round((width - pad * 2) * 0.24);
  const mainX = pad + sidebarW + 12;
  const mainW = width - mainX - pad;

  ctx.fillStyle = '#0A0A0B';
  ctx.strokeStyle = '#27272A';
  ctx.lineWidth = 1;
  drawRoundedRect(ctx, pad, pad, sidebarW, height - pad * 2, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#3F3F46';
  ctx.fillRect(pad + 12, pad + 14, 56, 8);
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i === 0 ? '#27272A' : '#18181B';
    ctx.fillRect(pad + 12, pad + 38 + i * 28, sidebarW - 24, 20);
  }

  const metrics = ['$142.8K MRR', '+38.4% NRR', '99.98% Uptime'];
  const cardGap = 10;
  const cardW = (mainW - cardGap * 2) / 3;
  metrics.forEach((metric, idx) => {
    const cx = mainX + idx * (cardW + cardGap);
    ctx.fillStyle = '#0A0A0B';
    ctx.strokeStyle = '#27272A';
    drawRoundedRect(ctx, cx, pad, cardW, 56, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#71717A';
    ctx.font = '10px Inter, system-ui, sans-serif';
    ctx.fillText('Metric', cx + 10, pad + 18);

    ctx.fillStyle = '#F4F4F5';
    ctx.font = 'bold 13px Inter, system-ui, sans-serif';
    ctx.fillText(metric, cx + 10, pad + 39);
  });

  const chartY = pad + 68;
  const chartH = height - chartY - pad;
  ctx.fillStyle = '#0A0A0B';
  ctx.strokeStyle = '#27272A';
  drawRoundedRect(ctx, mainX, chartY, mainW, chartH, 6);
  ctx.fill();
  ctx.stroke();

  const heights = [36, 52, 45, 68, 61, 82, 75, 94];
  const barGap = 8;
  const barW = (mainW - 32 - barGap * (heights.length - 1)) / heights.length;
  heights.forEach((pct, idx) => {
    const bh = Math.round(((chartH - 32) * pct) / 100);
    const bx = mainX + 16 + idx * (barW + barGap);
    const by = chartY + chartH - 16 - bh;
    ctx.fillStyle = idx === heights.length - 1 ? primaryColor : 'rgba(161,161,170,0.22)';
    ctx.fillRect(bx, by, barW, bh);
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = width / Math.max(1, height);
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function renderStepContent(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  width: number,
  height: number,
  primaryColor: string,
) {
  if (img) {
    drawCoverImage(ctx, img, width, height);
  } else {
    drawWireframe(ctx, width, height, primaryColor);
  }
}

export async function exportProductTourGif(
  tour: ProductTour,
  brandKit: BrandKit,
  localImages: Record<string, string>,
): Promise<Blob> {
  const isMobile = tour.frame_style === 'mobile';
  const width = isMobile ? 380 : 720;
  const height = isMobile ? 520 : 440;
  const chromeHeight = tour.frame_style === 'browser' ? 30 : 0;
  const viewH = height - chromeHeight;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }

  // Offscreen copy used cleanly to synthesize obscured blur rectangles without CSS backdrop-filter
  const scratchCanvas = document.createElement('canvas');
  scratchCanvas.width = width;
  scratchCanvas.height = viewH;
  const scratchCtx = scratchCanvas.getContext('2d');

  const loadedImages = await Promise.all(
    tour.steps.map((step) => loadImage(localImages[step.id] || step.imageUrl || '')),
  );

  const gif = GIFEncoder();

  tour.steps.forEach((step, idx) => {
    const img = loadedImages[idx];
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#0A0A0B';
    ctx.fillRect(0, 0, width, height);

    if (tour.frame_style === 'browser') {
      ctx.fillStyle = '#0A0A0B';
      ctx.fillRect(0, 0, width, chromeHeight);
      ctx.strokeStyle = '#27272A';
      ctx.beginPath();
      ctx.moveTo(0, chromeHeight - 0.5);
      ctx.lineTo(width, chromeHeight - 0.5);
      ctx.stroke();

      [14, 26, 38].forEach((cx) => {
        ctx.fillStyle = '#3F3F46';
        ctx.beginPath();
        ctx.arc(cx, chromeHeight / 2, 3.5, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = '#111113';
      drawRoundedRect(ctx, 52, 7, 132, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#71717A';
      ctx.font = '10px Inter, system-ui, sans-serif';
      ctx.fillText('app.yourproduct.com', 60, 18);
    }

    if (scratchCtx) {
      scratchCtx.clearRect(0, 0, width, viewH);
      renderStepContent(scratchCtx, img, width, viewH, brandKit.primaryColor);
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, chromeHeight, width, viewH);
    ctx.clip();

    const zoom = Math.max(1, step.zoom_scale || 1);
    const panX = zoom > 1 ? (((50 - step.x_percent) * 0.45) / 100) * width : 0;
    const panY = zoom > 1 ? (((50 - step.y_percent) * 0.45) / 100) * viewH : 0;

    ctx.translate(width / 2 + panX, chromeHeight + viewH / 2 + panY);
    ctx.scale(zoom, zoom);
    ctx.translate(-width / 2, -viewH / 2);

    renderStepContent(ctx, img, width, viewH, brandKit.primaryColor);

    // Draw redacted blur boxes using blurred scratch snapshot
    for (const region of step.blur_regions ?? []) {
      const bx = (region.x_percent / 100) * width;
      const by = (region.y_percent / 100) * viewH;
      const bw = Math.max(4, (region.width_percent / 100) * width);
      const bh = Math.max(4, (region.height_percent / 100) * viewH);

      ctx.save();
      drawRoundedRect(ctx, bx, by, bw, bh, 4);
      ctx.clip();
      ctx.filter = 'blur(8px)';
      ctx.drawImage(scratchCanvas, 0, 0);
      ctx.filter = 'none';
      ctx.fillStyle = 'rgba(10, 10, 11, 0.42)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.restore();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, bx, by, bw, bh, 4);
      ctx.stroke();
    }

    // Draw numbered hotspot anchor
    const hx = (step.x_percent / 100) * width;
    const hy = (step.y_percent / 100) * viewH;
    ctx.fillStyle = brandKit.primaryColor;
    ctx.beginPath();
    ctx.arc(hx, hy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(idx + 1), hx, hy + 0.5);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    ctx.restore();

    // Draw step callout card inside frame
    const cardW = Math.min(260, width - 32);
    const cardX = step.x_percent > 55 ? 16 : width - cardW - 16;
    const cardH = 88;
    const cardY = height - cardH - 16;

    ctx.fillStyle = '#111113';
    ctx.strokeStyle = '#27272A';
    ctx.lineWidth = 1;
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#A1A1AA';
    ctx.font = 'bold 9px Inter, system-ui, sans-serif';
    ctx.fillText(`STEP ${idx + 1} OF ${tour.steps.length}`, cardX + 14, cardY + 20);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 13px Inter, system-ui, sans-serif';
    ctx.fillText(step.title.slice(0, 32), cardX + 14, cardY + 39);

    ctx.fillStyle = '#D4D4D8';
    ctx.font = '11px Inter, system-ui, sans-serif';
    const descLines = wrapText(ctx, step.description || '', cardW - 28, 2);
    descLines.forEach((line, lineIdx) => {
      ctx.fillText(line, cardX + 14, cardY + 57 + lineIdx * 15);
    });

    const imageData = ctx.getImageData(0, 0, width, height);
    const palette = quantize(imageData.data, 256);
    const index = applyPalette(imageData.data, palette);
    gif.writeFrame(index, width, height, { palette, delay: 1400 });
  });

  gif.finish();
  return new Blob([new Uint8Array(gif.bytes())], { type: 'image/gif' });
}
