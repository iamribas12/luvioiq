import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Download, Play } from 'lucide-react';
import { api } from '../api/client';
import { LuvioWordmark } from '../components/ShowCraftLogo';

interface PublicVideoViewPageProps {
  id: string;
  onNavigateHome: () => void;
}

export default function PublicVideoViewPage({
  id,
  onNavigateHome,
}: PublicVideoViewPageProps) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-video', id],
    queryFn: () => api.getPublicVideoProject(id),
    retry: false,
  });

  const video = data?.video;
  const brand = data?.brandKit;

  useEffect(() => {
    if (!video) return;
    void fetch('/api/v1/public/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({ widgetType: 'video', targetSlug: id, eventName: 'view' }),
    }).catch(() => undefined);
  }, [video, id]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0A0A0B] text-sm text-zinc-400">
        Loading video reel...
      </div>
    );
  }

  if (isError || !video) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0A0A0B] px-4 text-center text-zinc-200">
        <h1 className="text-lg font-semibold">Video reel not found</h1>
        <p className="mt-1 text-xs text-zinc-400">
          This video reel could not be found or has not been saved yet.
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
  const mediaSrc = video.exportedUrl || video.bgMediaUrl;

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-zinc-100">
      <header className="border-b border-[#27272A] bg-[#111113]/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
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
          {video.exportedUrl && (
            <a
              href={video.exportedUrl}
              download={`${video.title || 'reel'}.mp4`}
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold text-white"
              style={{ backgroundColor: primary }}
            >
              <Download className="h-3.5 w-3.5" />
              Download MP4
            </a>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          <div className="flex justify-center md:col-span-5">
            <div className="w-full max-w-[300px] overflow-hidden rounded-2xl border border-[#27272A] bg-[#111113] shadow-2xl">
              {mediaSrc ? (
                <video
                  src={mediaSrc}
                  controls
                  playsInline
                  className="aspect-[9/16] w-full bg-black object-cover"
                  onPlay={() => {
                    void fetch('/api/v1/public/events', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      keepalive: true,
                      body: JSON.stringify({ widgetType: 'video', targetSlug: id, eventName: 'play' }),
                    }).catch(() => undefined);
                  }}
                />
              ) : (
                <div className="flex aspect-[9/16] flex-col items-center justify-center gap-3 p-6 text-center">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: primary }}
                  >
                    <Play className="ml-0.5 h-5 w-5 fill-current" />
                  </div>
                  <div className="text-sm font-semibold text-white">{video.title}</div>
                  <p className="text-xs text-zinc-400">
                    Export this reel as MP4 in Video Studio to unlock hosted browser playback.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="md:col-span-7">
            <h1 className="text-xl font-bold text-white">{video.title}</h1>
            <p className="mt-1 text-xs text-zinc-400">
              {video.aspect_ratio} · Timed Story Transcript
            </p>
            <div className="mt-4 space-y-2.5">
              {(video.script_segments ?? []).map((seg, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-[#27272A] bg-[#111113] p-3 text-xs"
                >
                  <div className="mb-1 font-mono text-[10px] text-zinc-500">
                    {seg.start_sec.toFixed(1)}s – {seg.end_sec.toFixed(1)}s
                  </div>
                  <p className="leading-relaxed text-zinc-200">{seg.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
