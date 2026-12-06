import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  Code2,
  Download,
  ExternalLink,
  FileText,
  Pause,
  Play,
  Plus,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { api, ApiError } from '../api/client';
import { MobilePaneTabs, type StudioPane } from '../components/MobilePaneTabs';
import { StudioSkeleton } from '../components/Skeleton';
import { useToast } from '../components/ToastProvider';
import { useStudioStore } from '../store/studioStore';
import type {
  BrandKit,
  ScriptSegment,
  VideoAspectRatio,
  VideoCaptionStyle,
  VideoProject,
} from '../types/showcraft';

interface VideoStudioProps {
  brandKit: BrandKit;
  onOpenEmbed?: (id: string) => void;
}

const CAPTION_STYLES: Array<{ id: VideoCaptionStyle; label: string }> = [
  { id: 'bold_center', label: 'Bold Center' },
  { id: 'minimal_bar', label: 'Minimal Bar' },
  { id: 'split_screen', label: 'Split Screen' },
  { id: 'ken_burns', label: 'Ken Burns' },
];

export default function VideoStudio({ brandKit, onOpenEmbed }: VideoStudioProps) {
  const { notify } = useToast();
  const [mobilePane, setMobilePane] = useState<StudioPane>('canvas');
  const qc = useQueryClient();
  const activeWorkspaceId = useStudioStore((s) => s.activeWorkspaceId);
  const { data: projects = [], isLoading: isLoadingProjects } = useQuery({
    queryKey: ['video-projects', activeWorkspaceId],
    queryFn: api.listVideoProjects,
  });

  const [project, setProject] = useState<VideoProject | null>(null);
  const [topicInput, setTopicInput] = useState('');
  const [playhead, setPlayhead] = useState(0);
  const [playing, setPlaying] = useState(false);

  const [bgImageFile, setBgImageFile] = useState<File | null>(null);
  const [bgImageUrl, setBgImageUrl] = useState<string>('');
  const [bgVideoFile, setBgVideoFile] = useState<File | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [localAudioUrl, setLocalAudioUrl] = useState<string>('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgElementRef = useRef<HTMLImageElement | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const workerRef = useRef<Worker | null>(null);

  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStatus, setExportStatus] = useState('');
  const [exportedUrl, setExportedUrl] = useState('');
  const [saveFeedback, setSaveFeedback] = useState('');

  useEffect(() => {
    setProject(null);
    setBgImageFile(null);
    setBgImageUrl('');
    setBgVideoFile(null);
    setAudioFile(null);
    setExportedUrl('');
  }, [activeWorkspaceId]);

  useEffect(() => {
    if (project) return;
    if (projects.length > 0) {
      const first = projects[0];
      setProject(first);
      setTopicInput(first.topic_or_url || first.title);
      if (first.exportedUrl) setExportedUrl(first.exportedUrl);
      if (first.bgMediaUrl && !/\.(mp4|webm|mov)$/i.test(first.bgMediaUrl)) {
        setBgImageUrl(first.bgMediaUrl);
      }
      return;
    }
    if (!isLoadingProjects) {
      const starter: VideoProject = {
        id: `video-draft-${Date.now()}`,
        workspaceId: activeWorkspaceId,
        title: 'Product Launch Reel',
        topic_or_url: 'Turn customer proof into conversion pipelines',
        script_segments: [
          {
            text: 'See how teams turn customer proof into interactive demos in minutes.',
            start_sec: 0,
            end_sec: 5,
            highlight_word: 'interactive',
          },
          {
            text: 'Render carousels, 3D views, and short-form video straight in the browser.',
            start_sec: 5,
            end_sec: 10,
            highlight_word: 'browser',
          },
        ],
        caption_style: 'bold_center',
        aspect_ratio: '9:16',
        bg_media_r2_key: '',
        exported_r2_key: '',
        createdAt: new Date().toISOString(),
      };
      setProject(starter);
      setTopicInput(starter.topic_or_url);
    }
  }, [projects, isLoadingProjects, project, activeWorkspaceId]);

  useEffect(() => {
    if (!bgImageUrl) {
      bgImgElementRef.current = null;
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      bgImgElementRef.current = img;
    };
    img.src = bgImageUrl;
  }, [bgImageUrl]);

  const generateMutation = useMutation({
    mutationFn: (topic: string) => api.generateVideoScript(topic),
    onSuccess: (res) => {
      setProject((prev) =>
        prev
          ? {
              ...prev,
              title: res.title || prev.title,
              topic_or_url: res.topic,
              script_segments: res.script_segments,
            }
          : prev,
      );
      setPlayhead(0);
      notify('30-second video script generated');
    },
    onError: (err) => {
      notify(err instanceof ApiError ? err.message : 'Script generation failed', 'error');
    },
  });

  const saveMutation = useMutation({
    mutationFn: (vp: VideoProject) =>
      projects.some((p) => p.id === vp.id)
        ? api.updateVideoProject(vp.id, vp)
        : api.createVideoProject(vp),
    onSuccess: (saved) => {
      setProject(saved);
      void qc.invalidateQueries({ queryKey: ['video-projects', activeWorkspaceId] });
      void qc.invalidateQueries({ queryKey: ['billing-usage'] });
      setSaveFeedback('Saved');
      notify('Video project saved');
      setTimeout(() => setSaveFeedback(''), 1800);
    },
    onError: (err) => {
      notify(err instanceof ApiError ? err.message : 'Failed to save video project', 'error');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteVideoProject(id),
    onSuccess: (_res, id) => {
      void qc.invalidateQueries({ queryKey: ['video-projects', activeWorkspaceId] });
      void qc.invalidateQueries({ queryKey: ['billing-usage'] });
      if (project?.id === id) setProject(null);
      notify('Video project deleted');
    },
    onError: (err) => {
      notify(err instanceof ApiError ? err.message : 'Failed to delete video project', 'error');
    },
  });

  const totalDuration = Math.max(
    5,
    ...(project?.script_segments ?? []).map((s) => s.end_sec),
  );

  // Playback timer
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setPlayhead((prev) => {
        const next = prev + dt;
        return next >= totalDuration ? 0 : next;
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, totalDuration]);

  // Sync uploaded/saved audio element with live playback state
  useEffect(() => {
    const audioEl = audioElRef.current;
    if (!audioEl) return;
    if (playing) {
      if (Math.abs(audioEl.currentTime - playhead) > 0.35) {
        audioEl.currentTime = playhead;
      }
      void audioEl.play().catch(() => undefined);
    } else {
      audioEl.pause();
    }
  }, [playing]);

  // Live canvas preview
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !project) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isSquare = project.aspect_ratio === '1:1';
    canvas.width = isSquare ? 420 : 324;
    canvas.height = isSquare ? 420 : 576;

    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = brandKit.bgColor || '#0A0A0B';
    ctx.fillRect(0, 0, w, h);

    const pct = Math.min(1, playhead / totalDuration);

    if (bgImgElementRef.current) {
      const img = bgImgElementRef.current;
      const scale = project.caption_style === 'ken_burns' ? 1 + pct * 0.14 : 1;
      const drawW = w * scale;
      const drawH = h * scale;
      ctx.save();
      ctx.globalAlpha = 0.65;
      ctx.drawImage(img, (w - drawW) / 2, (h - drawH) / 2, drawW, drawH);
      ctx.restore();
    } else if (project.caption_style === 'split_screen') {
      ctx.fillStyle = brandKit.primaryColor;
      ctx.fillRect(0, 0, w, Math.round(h * 0.44));
      ctx.fillStyle = '#111113';
      ctx.fillRect(0, Math.round(h * 0.44), w, Math.round(h * 0.56));
    } else {
      ctx.strokeStyle = '#27272A';
      ctx.lineWidth = 2;
      ctx.strokeRect(12, 12, w - 24, h - 24);
    }

    const brandLabel = brandKit.websiteUrl
      ? brandKit.websiteUrl.replace(/^https?:\/\//, '').split('/')[0]
      : 'LuvioIQ';

    ctx.fillStyle = brandKit.textColor || '#FAFAFA';
    ctx.font = `600 13px "${brandKit.headingFont}", Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(brandLabel, w / 2, 40);

    const seg =
      project.script_segments.find((s) => playhead >= s.start_sec && playhead < s.end_sec) ??
      project.script_segments[0];

    if (seg) {
      const boxY =
        project.caption_style === 'minimal_bar'
          ? h * 0.72
          : project.caption_style === 'split_screen'
            ? h * 0.54
            : h * 0.4;
      ctx.fillStyle = 'rgba(17, 17, 19, 0.88)';
      ctx.beginPath();
      ctx.roundRect(20, boxY, w - 40, 118, 8);
      ctx.fill();
      ctx.strokeStyle = '#27272A';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = `700 16px "${brandKit.headingFont}", Inter, sans-serif`;
      const words = seg.text.split(/\s+/);
      const lines: string[][] = [];
      let curr: string[] = [];
      for (const word of words) {
        const test = [...curr, word].join(' ');
        if (ctx.measureText(test).width > w - 72 && curr.length > 0) {
          lines.push(curr);
          curr = [word];
        } else {
          curr.push(word);
        }
      }
      if (curr.length > 0) lines.push(curr);

      const hl = seg.highlight_word.trim().toLowerCase();
      ctx.textAlign = 'left';
      lines.forEach((lw, li) => {
        const totalW = ctx.measureText(lw.join(' ')).width;
        let cx = w / 2 - totalW / 2;
        const cy = boxY + 42 + li * 24;
        for (const word of lw) {
          const clean = word.replace(/[.,!?;:]/g, '').toLowerCase();
          ctx.fillStyle =
            hl && clean === hl ? brandKit.primaryColor : brandKit.textColor || '#FAFAFA';
          ctx.fillText(word, cx, cy);
          cx += ctx.measureText(word + ' ').width;
        }
      });
    }

    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(20, h - 26, w - 40, 4);
    ctx.fillStyle = brandKit.primaryColor;
    ctx.fillRect(20, h - 26, (w - 40) * pct, 4);
  }, [brandKit, playhead, project, totalDuration, bgImageUrl]);

  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
    };
  }, []);

  const handleVoiceoverPreview = () => {
    if (!project || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const fullText = project.script_segments.map((s) => s.text).join(' ');
    const utter = new SpeechSynthesisUtterance(fullText);
    utter.rate = 1.05;
    window.speechSynthesis.speak(utter);
  };

  const handleBgMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !project) return;
    if (file.type.startsWith('image/')) {
      setBgImageFile(file);
      setBgVideoFile(null);
      setBgImageUrl(URL.createObjectURL(file));
    } else if (file.type.startsWith('video/')) {
      setBgVideoFile(file);
      setBgImageFile(null);
      setBgImageUrl('');
    }
    try {
      const uploaded = await api.uploadFile(file, 'faceless_reel');
      setProject((prev) =>
        prev
          ? {
              ...prev,
              bg_media_r2_key: uploaded.objectKey,
              bgMediaUrl: uploaded.publicUrl,
            }
          : prev,
      );
      if (file.type.startsWith('image/')) {
        setBgImageUrl(uploaded.publicUrl);
      }
      notify(`Uploaded ${file.name}`);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Background media upload failed', 'error');
    }
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !project) return;
    setAudioFile(file);
    setLocalAudioUrl(URL.createObjectURL(file));
    try {
      const uploaded = await api.uploadFile(file, 'faceless_reel');
      setProject((prev) =>
        prev
          ? {
              ...prev,
              audio_r2_key: uploaded.objectKey,
              audioUrl: uploaded.publicUrl,
            }
          : prev,
      );
      setLocalAudioUrl(uploaded.publicUrl);
      notify(`Uploaded audio ${file.name}`);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Audio upload failed', 'error');
    }
  };

  const handleDownloadSrt = () => {
    if (!project || project.script_segments.length === 0) return;
    const fmtTime = (sec: number) => {
      const h = Math.floor(sec / 3600);
      const m = Math.floor((sec % 3600) / 60);
      const s = Math.floor(sec % 60);
      const ms = Math.floor((sec % 1) * 1000);
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
    };
    const srt = project.script_segments
      .map((seg, i) => `${i + 1}\n${fmtTime(seg.start_sec)} --> ${fmtTime(seg.end_sec)}\n${seg.text}`)
      .join('\n\n');
    const blob = new Blob([srt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'captions'}.srt`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Downloaded .SRT subtitle file');
  };

  const fetchBufferFromUrl = async (url?: string): Promise<ArrayBuffer | undefined> => {
    if (!url) return undefined;
    try {
      const res = await fetch(url);
      return res.ok ? await res.arrayBuffer() : undefined;
    } catch {
      return undefined;
    }
  };

  const handleExportMp4 = async () => {
    if (!project) return;
    setExporting(true);
    setExportProgress(0.05);
    setExportStatus('Checking quota & starting encoder...');

    try {
      await api.trackMonthlyExport('video');
    } catch (err) {
      setExporting(false);
      setExportStatus('');
      notify(err instanceof ApiError ? err.message : 'Video export limit reached', 'error');
      return;
    }

    workerRef.current?.terminate();
    const worker = new Worker(
      new URL('../workers/videoRender.worker.ts', import.meta.url),
      { type: 'module' },
    );
    workerRef.current = worker;

    worker.onmessage = async (event) => {
      const msg = event.data;
      if (msg.type === 'status') {
        setExportStatus(msg.message);
        if (typeof msg.progress === 'number') setExportProgress(msg.progress);
      } else if (msg.type === 'done') {
        const blob = new Blob([msg.buffer], { type: 'video/mp4' });
        const localBlobUrl = URL.createObjectURL(blob);
        if (exportedUrl && exportedUrl.startsWith('blob:')) URL.revokeObjectURL(exportedUrl);
        setExportedUrl(localBlobUrl);
        setExportProgress(1);

        if (projects.some((p) => p.id === project.id)) {
          try {
            const uploaded = await api.uploadFile(
              blob,
              'faceless_reel',
              `${project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'reel'}.mp4`,
            );
            const saved = await api.updateVideoProject(project.id, {
              exported_r2_key: uploaded.objectKey,
            });
            setProject(saved);
            void qc.invalidateQueries({ queryKey: ['video-projects', activeWorkspaceId] });
          } catch {
            // Keep local download URL usable even if background save skips
          }
        }
        void qc.invalidateQueries({ queryKey: ['billing-usage'] });
        setExportStatus('Ready to download');
        setExporting(false);
        notify('MP4 video ready for download');
      } else if (msg.type === 'error') {
        setExportStatus(`Export failed: ${msg.error}`);
        setExporting(false);
        notify(`Video export failed: ${msg.error}`, 'error');
      }
    };

    const isRemoteVideo = Boolean(project.bgMediaUrl && /\.(mp4|webm|mov)$/i.test(project.bgMediaUrl));
    const bgImageBuffer = bgImageFile
      ? await bgImageFile.arrayBuffer()
      : !isRemoteVideo
        ? await fetchBufferFromUrl(project.bgMediaUrl)
        : undefined;
    const bgVideoBuffer = bgVideoFile
      ? await bgVideoFile.arrayBuffer()
      : isRemoteVideo
        ? await fetchBufferFromUrl(project.bgMediaUrl)
        : undefined;
    const audioBuffer = audioFile
      ? await audioFile.arrayBuffer()
      : await fetchBufferFromUrl(project.audioUrl);

    const isSquare = project.aspect_ratio === '1:1';
    const transferables: Transferable[] = [];
    if (bgImageBuffer) transferables.push(bgImageBuffer);
    if (bgVideoBuffer) transferables.push(bgVideoBuffer);
    if (audioBuffer) transferables.push(audioBuffer);

    worker.postMessage(
      {
        type: 'export-mp4',
        width: 1080,
        height: isSquare ? 1080 : 1920,
        fps: 12,
        durationSec: totalDuration,
        captionStyle: project.caption_style,
        brandPrimary: brandKit.primaryColor,
        brandSecondary: brandKit.secondaryColor,
        brandBg: brandKit.bgColor,
        brandText: brandKit.textColor,
        headingFont: brandKit.headingFont,
        bodyFont: brandKit.bodyFont,
        brandName: brandKit.websiteUrl
          ? brandKit.websiteUrl.replace(/^https?:\/\//, '').split('/')[0]
          : 'LuvioIQ',
        segments: project.script_segments,
        bgImageBuffer,
        bgVideoBuffer,
        audioBuffer,
      },
      transferables,
    );
  };

  const updateSegment = (idx: number, patch: Partial<ScriptSegment>) => {
    if (!project) return;
    setProject({
      ...project,
      script_segments: project.script_segments.map((seg, i) =>
        i === idx ? { ...seg, ...patch } : seg,
      ),
    });
  };

  if (!project) {
    return <StudioSkeleton />;
  }

  return (
    <div>
      <MobilePaneTabs
        activePane={mobilePane}
        onChange={setMobilePane}
        listLabel="Script"
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left Pane: Script & Voiceover */}
      <aside
        className={`space-y-4 rounded-lg border border-[#27272A] bg-[#111113] p-4 lg:col-span-4 lg:block ${
          mobilePane === 'list' ? 'block' : 'hidden'
        }`}
      >
        <div className="space-y-2 border-b border-[#27272A] pb-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-zinc-100">Script &amp; Audio</h2>
            <button
              type="button"
              onClick={() => {
                const draft: VideoProject = {
                  id: `video-draft-${Date.now()}`,
                  workspaceId: activeWorkspaceId,
                  title: 'New Video Reel',
                  topic_or_url: 'Product launch walkthrough',
                  script_segments: [
                    {
                      text: 'Turn customer proof into high-converting vertical reels.',
                      start_sec: 0,
                      end_sec: 5,
                      highlight_word: 'proof',
                    },
                  ],
                  caption_style: 'bold_center',
                  aspect_ratio: '9:16',
                  bg_media_r2_key: '',
                  exported_r2_key: '',
                  createdAt: new Date().toISOString(),
                };
                setProject(draft);
                setTopicInput(draft.topic_or_url);
                setBgImageFile(null);
                setBgImageUrl('');
                setBgVideoFile(null);
                setAudioFile(null);
                setExportedUrl('');
              }}
              className="text-[11px] font-medium text-indigo-400 hover:text-indigo-300"
            >
              + New Video
            </button>
          </div>
          {projects.length > 0 && (
            <select
              value={project.id}
              onChange={(e) => {
                const chosen = projects.find((p) => p.id === e.target.value);
                if (chosen) {
                  setProject(chosen);
                  setTopicInput(chosen.topic_or_url || chosen.title);
                  setExportedUrl(chosen.exportedUrl || '');
                  setBgImageFile(null);
                  setBgVideoFile(null);
                  setAudioFile(null);
                  setBgImageUrl(
                    chosen.bgMediaUrl && !/\.(mp4|webm|mov)$/i.test(chosen.bgMediaUrl)
                      ? chosen.bgMediaUrl
                      : '',
                  );
                }
              }}
              className="w-full rounded border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none"
            >
              {!projects.some((p) => p.id === project.id) && (
                <option value={project.id}>{project.title} (Unsaved)</option>
              )}
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (topicInput.trim()) generateMutation.mutate(topicInput.trim());
          }}
          className="space-y-2"
        >
          <label className="block text-[11px] font-medium text-zinc-400">
            Topic or Product URL
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
              placeholder="e.g. Interactive B2B product demos"
              className="flex-1 rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-white"
            />
            <button
              type="submit"
              disabled={generateMutation.isPending}
              className="shrink-0 rounded-md border border-[#27272A] bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-950 hover:bg-white disabled:opacity-50"
            >
              {generateMutation.isPending ? 'Writing...' : 'Generate Script'}
            </button>
          </div>
        </form>

        <div className="max-h-[300px] space-y-2 overflow-y-auto pr-1">
          {project.script_segments.map((seg, idx) => (
            <div
              key={idx}
              className="space-y-1.5 rounded-md border border-[#27272A] bg-[#0A0A0B] p-2.5"
            >
              <div className="flex items-center justify-between text-[10px] text-zinc-500">
                <span className="font-mono">
                  {seg.start_sec}s – {seg.end_sec}s
                </span>
                {project.script_segments.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setProject({
                        ...project,
                        script_segments: project.script_segments.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-zinc-500 hover:text-rose-400"
                    aria-label="Delete segment"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
              <textarea
                rows={2}
                value={seg.text}
                onChange={(e) => updateSegment(idx, { text: e.target.value })}
                className="w-full rounded border border-[#27272A] bg-[#111113] px-2 py-1 text-xs text-zinc-100"
              />
              <input
                type="text"
                value={seg.highlight_word}
                onChange={(e) => updateSegment(idx, { highlight_word: e.target.value })}
                placeholder="Accent word"
                className="w-full rounded border border-[#27272A] bg-[#111113] px-2 py-1 text-[11px] text-zinc-300"
              />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            const lastEnd =
              project.script_segments[project.script_segments.length - 1]?.end_sec ?? 0;
            setProject({
              ...project,
              script_segments: [
                ...project.script_segments,
                {
                  text: 'New script line',
                  start_sec: lastEnd,
                  end_sec: lastEnd + 5,
                  highlight_word: 'New',
                },
              ],
            });
          }}
          className="inline-flex w-full items-center justify-center gap-1 rounded-md border border-[#27272A] bg-[#0A0A0B] py-1.5 text-xs text-zinc-300 hover:border-zinc-500"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Segment
        </button>

        <div className="space-y-2 border-t border-[#27272A] pt-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleVoiceoverPreview}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border border-[#27272A] bg-[#0A0A0B] py-1.5 text-xs text-zinc-200 hover:border-zinc-500"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Read Script Aloud
            </button>
            <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#27272A] bg-[#0A0A0B] py-1.5 text-xs text-zinc-200 hover:border-zinc-500">
              <Upload className="h-3.5 w-3.5" />
              {audioFile ? audioFile.name.slice(0, 12) : project.audio_r2_key ? 'Audio Saved' : 'Upload MP3'}
              <input
                type="file"
                accept=".mp3,.wav"
                onChange={handleAudioUpload}
                className="hidden"
              />
            </label>
          </div>

          <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-dashed border-[#27272A] bg-[#0A0A0B] py-2 text-xs text-zinc-300 hover:border-zinc-500">
            <Upload className="h-3.5 w-3.5" />
            {bgVideoFile?.name || bgImageFile?.name || (project.bg_media_r2_key ? 'Media Uploaded' : 'Upload Background Image / Video')}
            <input
              type="file"
              accept=".png,.jpg,.jpeg,.webp,.mp4,.webm"
              onChange={handleBgMediaUpload}
              className="hidden"
            />
          </label>
        </div>
      </aside>

      {/* Center Pane: Live 9:16 Canvas Preview */}
      <section
        className={`flex-col rounded-lg border border-[#27272A] bg-[#111113] p-4 lg:col-span-5 lg:flex ${
          mobilePane === 'canvas' ? 'flex' : 'hidden'
        }`}
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#27272A] pb-3">
          <span className="text-xs font-semibold text-zinc-100">
            Preview ({project.aspect_ratio})
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {projects.some((p) => p.id === project.id) && (
              <>
                <button
                  type="button"
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate(project.id)}
                  className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                  aria-label="Delete video project"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
                {onOpenEmbed && (
                  <button
                    type="button"
                    onClick={() => onOpenEmbed(project.id)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-zinc-200 hover:border-zinc-500"
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    Embed
                  </button>
                )}
                {projects.some((p) => p.id === project.id) && (
                  <a
                    href={`/view/video/${encodeURIComponent(project.id)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-zinc-200 hover:border-zinc-500"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Watch Page
                  </a>
                )}
                <button
                  type="button"
                  onClick={handleDownloadSrt}
                  disabled={project.script_segments.length === 0}
                  className="inline-flex items-center gap-1 rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-zinc-200 hover:border-zinc-500 disabled:opacity-40"
                  title="Download timed subtitles (.srt)"
                >
                  <FileText className="h-3.5 w-3.5" />
                  .SRT
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => saveMutation.mutate(project)}
              disabled={saveMutation.isPending}
              className="inline-flex items-center gap-1 rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-1.5 text-xs text-zinc-200 hover:border-zinc-500"
            >
              {saveFeedback ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : null}
              {saveMutation.isPending ? 'Saving...' : saveFeedback || 'Save'}
            </button>
            <button
              type="button"
              onClick={handleExportMp4}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
              style={{ backgroundColor: brandKit.primaryColor }}
            >
              <Download className="h-3.5 w-3.5" />
              {exporting ? 'Exporting...' : 'Export MP4'}
            </button>
          </div>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center rounded-md border border-[#27272A] bg-[#0A0A0B] p-4">
          {(localAudioUrl || project.audioUrl) && (
            <audio
              ref={audioElRef}
              src={localAudioUrl || project.audioUrl}
              preload="auto"
              className="hidden"
            />
          )}
          <div className="relative">
            {bgImageUrl && (
              <img
                src={bgImageUrl}
                alt="Background preview"
                className="pointer-events-none absolute inset-0 h-full w-full rounded object-cover opacity-35"
              />
            )}
            <canvas
              ref={canvasRef}
              className="relative max-h-[470px] rounded border border-[#27272A]"
            />
          </div>

          <div className="mt-4 flex w-full max-w-xs items-center gap-3">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#27272A] bg-[#111113] text-zinc-100 hover:border-zinc-500"
              aria-label={playing ? 'Pause' : 'Play'}
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
            <input
              type="range"
              min={0}
              max={totalDuration}
              step={0.1}
              value={playhead}
              onChange={(e) => setPlayhead(Number(e.target.value))}
              className="flex-1 accent-zinc-200"
            />
            <span className="font-mono text-[11px] text-zinc-400">
              {playhead.toFixed(1)}s
            </span>
          </div>
        </div>

        {(exportStatus || exportedUrl) && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#27272A] bg-[#0A0A0B] p-3 text-xs">
            <span className="text-zinc-300">{exportStatus}</span>
            {exportedUrl && (
              <a
                href={exportedUrl}
                download="luvioiq-video-1080x1920.mp4"
                className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 font-medium text-white"
              >
                <Download className="h-3.5 w-3.5" />
                Download MP4
              </a>
            )}
            {exporting && exportProgress > 0 && (
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${Math.round(exportProgress * 100)}%`,
                    backgroundColor: brandKit.primaryColor,
                  }}
                />
              </div>
            )}
          </div>
        )}
      </section>

      {/* Right Pane: Caption Style Variants & Aspect Ratio */}
      <aside
        className={`space-y-4 rounded-lg border border-[#27272A] bg-[#111113] p-4 lg:col-span-3 lg:block ${
          mobilePane === 'properties' ? 'block' : 'hidden'
        }`}
      >
        <div className="border-b border-[#27272A] pb-2.5">
          <h3 className="text-xs font-semibold text-zinc-100">Caption &amp; Format</h3>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-zinc-400">Project Title</label>
          <input
            type="text"
            value={project.title}
            onChange={(e) => setProject({ ...project, title: e.target.value })}
            className="mt-1 w-full rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-white"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-zinc-400">Aspect Ratio</label>
          <div className="mt-1 grid grid-cols-2 gap-1.5">
            {(['9:16', '1:1'] as VideoAspectRatio[]).map((ratio) => (
              <button
                key={ratio}
                type="button"
                onClick={() => setProject({ ...project, aspect_ratio: ratio })}
                className={`rounded border py-1.5 text-xs font-medium ${
                  project.aspect_ratio === ratio
                    ? 'border-zinc-500 bg-zinc-800 text-white'
                    : 'border-[#27272A] bg-[#0A0A0B] text-zinc-400'
                }`}
              >
                {ratio}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-zinc-400">Caption Style</label>
          <div className="mt-1 space-y-1.5">
            {CAPTION_STYLES.map((cs) => (
              <button
                key={cs.id}
                type="button"
                onClick={() => setProject({ ...project, caption_style: cs.id })}
                className={`flex w-full items-center justify-between rounded-md border px-3 py-2 text-left text-xs ${
                  project.caption_style === cs.id
                    ? 'border-zinc-500 bg-zinc-800 text-white'
                    : 'border-[#27272A] bg-[#0A0A0B] text-zinc-400'
                }`}
              >
                <span>{cs.label}</span>
                {project.caption_style === cs.id && <Check className="h-3.5 w-3.5" />}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 border-t border-[#27272A] pt-3">
          <div className="text-[11px] font-medium text-zinc-400">Active Brand Colors</div>
          <div className="flex gap-2">
            {[brandKit.primaryColor, brandKit.secondaryColor, brandKit.bgColor].map((c, i) => (
              <div
                key={i}
                className="flex flex-1 items-center gap-1.5 rounded border border-[#27272A] bg-[#0A0A0B] p-1.5"
              >
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-sm border border-white/15"
                  style={{ backgroundColor: c }}
                />
                <span className="truncate font-mono text-[10px] text-zinc-300">{c}</span>
              </div>
            ))}
          </div>
        </div>
      </aside>
      </div>
    </div>
  );
}
