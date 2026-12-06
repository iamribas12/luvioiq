import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

export interface VideoRenderSegment {
  text: string;
  start_sec: number;
  end_sec: number;
  highlight_word: string;
}

export interface VideoRenderMessage {
  type: 'export-mp4';
  width: number;
  height: number;
  fps: number;
  durationSec: number;
  captionStyle: 'bold_center' | 'minimal_bar' | 'split_screen' | 'ken_burns';
  brandPrimary: string;
  brandSecondary: string;
  brandBg: string;
  brandText: string;
  headingFont: string;
  bodyFont: string;
  brandName: string;
  segments: VideoRenderSegment[];
  bgImageBuffer?: ArrayBuffer;
  bgVideoBuffer?: ArrayBuffer;
  audioBuffer?: ArrayBuffer;
}

let ffmpeg: FFmpeg | null = null;

async function ensureFFmpeg(onProgress: (message: string, progress?: number) => void) {
  if (ffmpeg && ffmpeg.loaded) return ffmpeg;
  ffmpeg = new FFmpeg();
  ffmpeg.on('progress', ({ progress }) => {
    onProgress('Encoding MP4...', Math.min(0.98, Math.max(0.5, 0.5 + progress * 0.48)));
  });

  const supportsMT = typeof SharedArrayBuffer !== 'undefined';
  const baseURL = supportsMT
    ? 'https://unpkg.com/@ffmpeg/core-mt@0.12.6/dist/esm'
    : 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';

  await ffmpeg.load({
    coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
    wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
    ...(supportsMT
      ? { workerURL: await toBlobURL(`${baseURL}/ffmpeg-core.worker.js`, 'text/javascript') }
      : {}),
  });
  return ffmpeg;
}

function drawCaptionLines(
  ctx: OffscreenCanvasRenderingContext2D,
  segment: VideoRenderSegment,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  textColor: string,
  highlightColor: string,
) {
  const words = segment.text.split(/\s+/);
  const lines: string[][] = [];
  let current: string[] = [];

  for (const word of words) {
    const test = [...current, word].join(' ');
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = [word];
    } else {
      current.push(word);
    }
  }
  if (current.length > 0) lines.push(current);

  const highlightLower = segment.highlight_word.trim().toLowerCase();
  ctx.textAlign = 'left';

  lines.forEach((lineWords, lineIdx) => {
    const lineStr = lineWords.join(' ');
    const totalW = ctx.measureText(lineStr).width;
    let cursorX = x - totalW / 2;
    const lineY = y + lineIdx * lineHeight;

    for (const word of lineWords) {
      const clean = word.replace(/[.,!?;:]/g, '').toLowerCase();
      ctx.fillStyle = highlightLower && clean === highlightLower ? highlightColor : textColor;
      ctx.fillText(word, cursorX, lineY);
      cursorX += ctx.measureText(word + ' ').width;
    }
  });
}

function drawFrame(
  ctx: OffscreenCanvasRenderingContext2D,
  req: VideoRenderMessage,
  t: number,
  bgBitmap: ImageBitmap | null,
  transparentOverlayOnly: boolean,
) {
  const { width, height, captionStyle, brandPrimary, brandSecondary, brandBg, brandText, brandName, segments } =
    req;

  ctx.clearRect(0, 0, width, height);

  if (!transparentOverlayOnly) {
    ctx.fillStyle = brandBg || '#0A0A0B';
    ctx.fillRect(0, 0, width, height);

    if (bgBitmap) {
      const zoom = captionStyle === 'ken_burns' ? 1 + (t / Math.max(1, req.durationSec)) * 0.14 : 1;
      const drawW = width * zoom;
      const drawH = height * zoom;
      const dx = (width - drawW) / 2;
      const dy = (height - drawH) / 2;
      ctx.drawImage(bgBitmap, dx, dy, drawW, drawH);
      ctx.fillStyle = 'rgba(10, 10, 11, 0.48)';
      ctx.fillRect(0, 0, width, height);
    } else if (captionStyle === 'split_screen') {
      ctx.fillStyle = brandPrimary;
      ctx.fillRect(0, 0, width, Math.round(height * 0.45));
      ctx.fillStyle = '#111113';
      ctx.fillRect(0, Math.round(height * 0.45), width, Math.round(height * 0.55));
    } else {
      ctx.strokeStyle = 'rgba(161, 161, 170, 0.16)';
      ctx.lineWidth = 4;
      ctx.strokeRect(36, 36, width - 72, height - 72);
    }
  }

  // Brand Header Label
  ctx.fillStyle = brandText || '#FAFAFA';
  ctx.font = `600 32px "${req.headingFont}", Inter, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(brandName, width / 2, 112);

  const active =
    segments.find((s) => t >= s.start_sec && t < s.end_sec) ?? segments[segments.length - 1];

  if (active) {
    if (captionStyle === 'minimal_bar') {
      const barH = 260;
      const barY = height - 380;
      ctx.fillStyle = 'rgba(17, 17, 19, 0.9)';
      ctx.fillRect(64, barY, width - 128, barH);
      ctx.fillStyle = brandPrimary;
      ctx.fillRect(64, barY, 10, barH);
      ctx.font = `600 44px "${req.bodyFont}", Inter, sans-serif`;
      drawCaptionLines(
        ctx,
        active,
        width / 2,
        barY + 95,
        width - 200,
        58,
        '#FAFAFA',
        brandSecondary || brandPrimary,
      );
    } else {
      const boxY = captionStyle === 'split_screen' ? height * 0.56 : height * 0.42;
      ctx.fillStyle = 'rgba(10, 10, 11, 0.82)';
      ctx.beginPath();
      ctx.roundRect(64, boxY, width - 128, 340, 16);
      ctx.fill();
      ctx.strokeStyle = '#27272A';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.font = `700 52px "${req.headingFont}", Inter, sans-serif`;
      drawCaptionLines(
        ctx,
        active,
        width / 2,
        boxY + 120,
        width - 210,
        68,
        '#FAFAFA',
        brandPrimary,
      );
    }
  }

  // Timeline progress bar
  const pct = Math.min(1, t / Math.max(1, req.durationSec));
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(64, height - 80, width - 128, 8);
  ctx.fillStyle = brandPrimary;
  ctx.fillRect(64, height - 80, (width - 128) * pct, 8);
}

self.onmessage = async (event: MessageEvent<VideoRenderMessage>) => {
  const req = event.data;
  if (req.type !== 'export-mp4') return;

  try {
    self.postMessage({ type: 'status', message: 'Preparing HD video exporter...', progress: 0.05 });
    const instance = await ensureFFmpeg((message, progress) => {
      self.postMessage({ type: 'status', message, progress });
    });

    let bgBitmap: ImageBitmap | null = null;
    if (req.bgImageBuffer) {
      const imgBlob = new Blob([req.bgImageBuffer]);
      bgBitmap = await createImageBitmap(imgBlob);
    }

    const canvas = new OffscreenCanvas(req.width, req.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Video canvas unavailable');

    const totalFrames = Math.max(1, Math.floor(req.durationSec * req.fps));
    const hasBgVideo = Boolean(req.bgVideoBuffer);

    self.postMessage({
      type: 'status',
      message: `Generating ${totalFrames} video frames...`,
      progress: 0.15,
    });

    for (let i = 0; i < totalFrames; i++) {
      const t = i / req.fps;
      drawFrame(ctx, req, t, bgBitmap, hasBgVideo);
      const blob = await canvas.convertToBlob({ type: 'image/png' });
      const fileName = `frame_${String(i).padStart(4, '0')}.png`;
      await instance.writeFile(fileName, await fetchFile(blob));
    }

    if (bgBitmap) bgBitmap.close();

    const args: string[] = [];
    if (hasBgVideo && req.bgVideoBuffer) {
      await instance.writeFile('bg.mp4', new Uint8Array(req.bgVideoBuffer));
      args.push(
        '-stream_loop',
        '-1',
        '-i',
        'bg.mp4',
        '-framerate',
        String(req.fps),
        '-i',
        'frame_%04d.png',
      );
      if (req.audioBuffer) {
        await instance.writeFile('voice.mp3', new Uint8Array(req.audioBuffer));
        args.push('-i', 'voice.mp3');
      }
      args.push(
        '-filter_complex',
        `[0:v]scale=${req.width}:${req.height}:force_original_aspect_ratio=increase,crop=${req.width}:${req.height}[bg];[bg][1:v]overlay=0:0:shortest=1[outv]`,
        '-map',
        '[outv]',
      );
      if (req.audioBuffer) {
        args.push('-map', '2:a', '-c:a', 'aac', '-shortest');
      }
    } else {
      args.push('-framerate', String(req.fps), '-i', 'frame_%04d.png');
      if (req.audioBuffer) {
        await instance.writeFile('voice.mp3', new Uint8Array(req.audioBuffer));
        args.push('-i', 'voice.mp3', '-c:a', 'aac', '-shortest');
      }
    }

    args.push(
      '-t',
      String(req.durationSec),
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      'output.mp4',
    );

    self.postMessage({ type: 'status', message: 'Muxing 1080×1920 MP4...', progress: 0.6 });
    await instance.exec(args);

    const outData = (await instance.readFile('output.mp4')) as Uint8Array;
    const copy = new Uint8Array(outData.byteLength);
    copy.set(outData);
    const outBuffer = copy.buffer;

    for (let i = 0; i < totalFrames; i++) {
      await instance.deleteFile(`frame_${String(i).padStart(4, '0')}.png`).catch(() => undefined);
    }
    await instance.deleteFile('bg.mp4').catch(() => undefined);
    await instance.deleteFile('voice.mp3').catch(() => undefined);
    await instance.deleteFile('output.mp4').catch(() => undefined);

    self.postMessage({ type: 'done', buffer: outBuffer }, { transfer: [outBuffer] });
  } catch (err) {
    self.postMessage({
      type: 'error',
      error: err instanceof Error ? err.message : String(err),
    });
  }
};
