import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, RotateCcw, Star, Video, Square, ArrowLeft } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { applyBrandKitCssVars } from '../providers/BrandThemeProvider';

interface CollectPageProps {
  workspaceSlug: string;
  onNavigateHome?: () => void;
}

const MAX_SECONDS = 30;

export default function CollectPage({ workspaceSlug, onNavigateHome }: CollectPageProps) {
  const {
    data,
    isLoading: workspaceLoading,
    isError: workspaceError,
  } = useQuery({
    queryKey: ['public-workspace', workspaceSlug],
    queryFn: () => api.getPublicWorkspace(workspaceSlug),
    retry: false,
  });

  useEffect(() => {
    if (data?.brandKit) {
      applyBrandKitCssVars(data.brandKit);
    }
  }, [data?.brandKit]);

  const [mode, setMode] = useState<'text' | 'video'>('text');
  const [authorName, setAuthorName] = useState('');
  const [authorRole, setAuthorRole] = useState('');
  const [authorCompany, setAuthorCompany] = useState('');
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState('');

  // MediaRecorder state
  const videoPreviewRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const [recording, setRecording] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(MAX_SECONDS);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string>('');
  const [cameraError, setCameraError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  useEffect(() => {
    return () => {
      stopStream();
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    };
  }, [recordedUrl]);

  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          recorderRef.current?.stop();
          setRecording(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [recording]);

  const startRecording = async () => {
    setCameraError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (videoPreviewRef.current) {
        videoPreviewRef.current.srcObject = stream;
        await videoPreviewRef.current.play();
      }

      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        setRecordedBlob(blob);
        const url = URL.createObjectURL(blob);
        setRecordedUrl(url);
        stopStream();
      };

      setRecordedBlob(null);
      setRecordedUrl('');
      setSecondsLeft(MAX_SECONDS);
      setRecording(true);
      recorder.start();
    } catch {
      setCameraError('Camera or microphone permission was denied or unavailable.');
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setRecording(false);
  };

  const retakeVideo = () => {
    if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    setRecordedBlob(null);
    setRecordedUrl('');
    setSecondsLeft(MAX_SECONDS);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim()) return;
    if (!content.trim() && !recordedBlob) {
      setSubmitError('Please write a short review or record a video clip.');
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    try {
      let videoR2Key = '';
      if (recordedBlob) {
        const uploaded = await api.uploadPublicTestimonialMedia(
          workspaceSlug,
          recordedBlob,
          `testimonial-${Date.now()}.webm`,
        );
        videoR2Key = uploaded.objectKey;
      }

      await api.submitPublicTestimonial(workspaceSlug, {
        authorName: authorName.trim(),
        authorRole: authorRole.trim(),
        authorCompany: authorCompany.trim(),
        rating,
        content: content.trim() || 'Recorded a 30-second video review.',
        videoR2Key,
      });
      setSubmitted(true);
    } catch (err) {
      setSubmitError(
        err instanceof ApiError || err instanceof Error ? err.message : 'Submission failed',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (workspaceLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0A0A0B] text-sm text-zinc-400">
        Loading collector...
      </div>
    );
  }

  if (workspaceError || !data?.workspace) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0A0A0B] px-4 text-center text-zinc-200">
        <h1 className="text-lg font-semibold">Collector link unavailable</h1>
        <p className="mt-1 text-xs text-zinc-400">
          No workspace matches “{workspaceSlug}”. Check the link with the sender.
        </p>
        {onNavigateHome && (
          <button
            type="button"
            onClick={onNavigateHome}
            className="mt-4 rounded-md border border-[#27272A] bg-[#111113] px-4 py-2 text-xs font-medium text-white hover:border-zinc-500"
          >
            Go Home
          </button>
        )}
      </div>
    );
  }

  const brand = data?.brandKit;
  const primaryColor = brand?.primaryColor ?? '#2563EB';
  const bgColor = brand?.bgColor ?? '#0A0A0B';
  const textColor = brand?.textColor ?? '#FAFAFA';
  const workspaceName = data?.workspace?.name ?? workspaceSlug;

  return (
    <div
      className="min-h-screen px-4 py-10 sm:px-6"
      style={{
        backgroundColor: bgColor,
        color: textColor,
        fontFamily: `"${brand?.bodyFont ?? 'Inter'}", system-ui, sans-serif`,
      }}
    >
      <div className="mx-auto max-w-xl">
        {onNavigateHome && (
          <button
            type="button"
            onClick={onNavigateHome}
            className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Workspace
          </button>
        )}

        <div className="rounded-lg border border-[#27272A] bg-[#111113] p-6 sm:p-8 text-zinc-100">
          <div className="flex items-center gap-3 border-b border-[#27272A] pb-5">
            {brand?.logoUrl ? (
              <img
                src={brand.logoUrl}
                alt={workspaceName}
                className="h-9 w-9 rounded-md border border-white/10 object-contain p-1"
              />
            ) : (
              <div
                className="flex h-9 w-9 items-center justify-center rounded-md text-xs font-bold text-white"
                style={{ backgroundColor: primaryColor }}
              >
                {workspaceName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <h1
                className="text-lg font-semibold tracking-tight text-white"
                style={{ fontFamily: `"${brand?.headingFont ?? 'Plus Jakarta Sans'}", sans-serif` }}
              >
                Share your experience with {workspaceName}
              </h1>
              <p className="text-xs text-zinc-400">
                Record a quick 30-second video or write a brief testimonial.
              </p>
            </div>
          </div>

          {submitted ? (
            <div className="py-10 text-center">
              <CheckCircle2
                className="mx-auto h-10 w-10"
                style={{ color: brand?.secondaryColor ?? '#10B981' }}
              />
              <h2 className="mt-4 text-base font-semibold text-white">
                Thank you for your review
              </h2>
              <p className="mt-1 text-sm text-zinc-400">
                Your submission has been sent to {workspaceName} for review.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setContent('');
                  retakeVideo();
                }}
                className="mt-6 rounded-md border border-[#27272A] bg-[#0A0A0B] px-4 py-2 text-xs font-medium text-zinc-200 hover:border-zinc-500"
              >
                Submit another response
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              {/* Mode Switcher */}
              <div className="grid grid-cols-2 gap-2 rounded-md border border-[#27272A] bg-[#0A0A0B] p-1">
                <button
                  type="button"
                  onClick={() => setMode('text')}
                  className={`rounded py-1.5 text-xs font-medium transition ${
                    mode === 'text' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Write Review
                </button>
                <button
                  type="button"
                  onClick={() => setMode('video')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded py-1.5 text-xs font-medium transition ${
                    mode === 'video' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Video className="h-3.5 w-3.5" />
                  Record Video (30s)
                </button>
              </div>

              {mode === 'video' && (
                <div className="space-y-3 rounded-md border border-[#27272A] bg-[#0A0A0B] p-4">
                  <div className="relative aspect-video overflow-hidden rounded border border-[#27272A] bg-zinc-950">
                    {recordedUrl ? (
                      <video src={recordedUrl} controls className="h-full w-full object-cover" />
                    ) : (
                      <video
                        ref={videoPreviewRef}
                        muted
                        playsInline
                        className="h-full w-full object-cover"
                      />
                    )}
                    {recording && (
                      <div className="absolute right-3 top-3 rounded border border-red-500/40 bg-red-950/85 px-2.5 py-1 font-mono text-xs text-red-200">
                        REC 00:{String(secondsLeft).padStart(2, '0')}
                      </div>
                    )}
                  </div>

                  {cameraError && <p className="text-xs text-amber-400">{cameraError}</p>}

                  <div className="flex flex-wrap items-center gap-2">
                    {!recording && !recordedUrl && (
                      <button
                        type="button"
                        onClick={startRecording}
                        className="inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium text-white"
                        style={{ backgroundColor: primaryColor }}
                      >
                        <Video className="h-3.5 w-3.5" />
                        Start 30s Recording
                      </button>
                    )}
                    {recording && (
                      <button
                        type="button"
                        onClick={stopRecording}
                        className="inline-flex items-center gap-1.5 rounded-md border border-red-500/40 bg-red-600 px-3.5 py-2 text-xs font-medium text-white"
                      >
                        <Square className="h-3.5 w-3.5" />
                        Stop Recording
                      </button>
                    )}
                    {recordedUrl && (
                      <button
                        type="button"
                        onClick={retakeVideo}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#111113] px-3.5 py-2 text-xs font-medium text-zinc-200 hover:border-zinc-500"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Retake Video
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Rating */}
              <div>
                <label className="block text-xs font-medium text-zinc-400">Rating</label>
                <div className="mt-1.5 flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      className="rounded p-1 hover:bg-zinc-800"
                      aria-label={`Rate ${n} stars`}
                    >
                      <Star
                        className={`h-5 w-5 ${
                          n <= rating ? 'fill-amber-400 text-amber-400' : 'text-zinc-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Quote / Caption */}
              <div>
                <label className="block text-xs font-medium text-zinc-400">
                  {mode === 'video' ? 'Optional Written Summary' : 'Your Testimonial'}
                </label>
                <textarea
                  rows={4}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="How has this product helped your team?"
                  className="mt-1.5 w-full rounded-md border border-[#27272A] bg-[#0A0A0B] p-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
                />
              </div>

              {/* Author Metadata */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Your Name *"
                  className="rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={authorRole}
                  onChange={(e) => setAuthorRole(e.target.value)}
                  placeholder="Job Title"
                  className="rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={authorCompany}
                  onChange={(e) => setAuthorCompany(e.target.value)}
                  placeholder="Company"
                  className="rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
                />
              </div>

              {submitError && <p className="text-xs text-rose-400">{submitError}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-md py-2.5 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
                style={{ backgroundColor: primaryColor }}
              >
                {submitting ? 'Submitting...' : 'Submit Testimonial'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
