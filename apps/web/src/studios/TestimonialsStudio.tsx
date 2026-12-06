import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  ExternalLink,
  Link2,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { api, ApiError } from '../api/client';
import { FloatingMenu } from '../components/FloatingPopover';
import { TableRowSkeleton } from '../components/Skeleton';
import { useToast } from '../components/ToastProvider';
import { useStudioStore } from '../store/studioStore';
import { parseCsvRows } from '../utils/csv';
import type {
  BrandKit,
  Testimonial,
  TestimonialLayoutVariant,
} from '../types/showcraft';

interface TestimonialsStudioProps {
  brandKit: BrandKit;
  workspaceSlug: string;
  onOpenCollectPage: (slug: string) => void;
  onOpenEmbed: (slug: string, layout: TestimonialLayoutVariant) => void;
}

const LAYOUT_VARIANTS: Array<{ id: TestimonialLayoutVariant; label: string }> = [
  { id: 'bento', label: 'Bento Grid' },
  { id: 'marquee', label: 'Marquee' },
  { id: 'masonry', label: 'Masonry' },
  { id: 'carousel', label: 'Spotlight Carousel' },
  { id: 'minimal', label: 'Minimal Cards' },
  { id: 'fomo', label: 'FOMO Toast' },
];

export default function TestimonialsStudio({
  brandKit,
  workspaceSlug,
  onOpenCollectPage,
  onOpenEmbed,
}: TestimonialsStudioProps) {
  const { notify } = useToast();
  const qc = useQueryClient();
  const { testimonialLayout, setTestimonialLayout } = useStudioStore();
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [socialImportOpen, setSocialImportOpen] = useState(false);
  const [fetchingUrl, setFetchingUrl] = useState(false);
  const [socialSource, setSocialSource] = useState<'X / Twitter' | 'LinkedIn' | 'G2' | 'Trustpilot' | 'Product Hunt'>('G2');
  const [socialPostUrl, setSocialPostUrl] = useState('');
  const [socialAuthor, setSocialAuthor] = useState('');
  const [socialRole, setSocialRole] = useState('');
  const [socialQuote, setSocialQuote] = useState('');
  const [editModal, setEditModal] = useState<{
    open: boolean;
    id?: string;
    authorName: string;
    authorRole: string;
    authorCompany: string;
    rating: number;
    content: string;
  }>({ open: false, authorName: '', authorRole: '', authorCompany: '', rating: 5, content: '' });
  const [csvText, setCsvText] = useState(
    'author_name,role,company,rating,content\nPriya Nair,VP Product,FinCorp,5,"Cleanest product tour widget we have used."\nLiam Chen,Growth Lead,MetricFlow,5,"Setup took under five minutes."',
  );

  const { data: testimonials = [], isLoading } = useQuery({
    queryKey: ['testimonials', workspaceSlug],
    queryFn: () => api.listTestimonials(),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'pending' | 'approved' }) =>
      api.updateTestimonialStatus(id, status),
    onMutate: async ({ id, status }) => {
      await qc.cancelQueries({ queryKey: ['testimonials', workspaceSlug] });
      const prev = qc.getQueryData<Testimonial[]>(['testimonials', workspaceSlug]);
      qc.setQueryData<Testimonial[]>(['testimonials', workspaceSlug], (curr = []) =>
        curr.map((item) => (item.id === id ? { ...item, status } : item)),
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(['testimonials', workspaceSlug], ctx.prev);
      notify('Failed to update status', 'error');
    },
    onSuccess: (updated) => {
      notify(`Testimonial marked as ${updated.status}`);
    },
  });

  const bulkMutation = useMutation({
    mutationFn: api.bulkImportTestimonials,
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ['testimonials', workspaceSlug] });
      void qc.invalidateQueries({ queryKey: ['billing-usage'] });
      setCsvModalOpen(false);
      setSocialImportOpen(false);
      setSocialPostUrl('');
      setSocialAuthor('');
      setSocialRole('');
      setSocialQuote('');
      notify(`Imported ${res.count} testimonials`);
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : 'CSV import failed';
      notify(msg, 'error');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: api.deleteTestimonial,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['testimonials', workspaceSlug] });
      void qc.invalidateQueries({ queryKey: ['billing-usage'] });
      notify('Testimonial removed');
    },
    onError: (err) => {
      notify(err instanceof ApiError ? err.message : 'Failed to delete testimonial', 'error');
    },
  });

  const saveEditMutation = useMutation({
    mutationFn: async () => {
      if (editModal.id) {
        return await api.updateTestimonial(editModal.id, {
          authorName: editModal.authorName.trim(),
          authorRole: editModal.authorRole.trim(),
          authorCompany: editModal.authorCompany.trim(),
          rating: editModal.rating,
          content: editModal.content.trim(),
        });
      }
      const res = await api.bulkImportTestimonials([
        {
          authorName: editModal.authorName.trim(),
          authorRole: editModal.authorRole.trim(),
          authorCompany: editModal.authorCompany.trim(),
          rating: editModal.rating,
          content: editModal.content.trim(),
          status: 'approved',
        },
      ]);
      return res.items[0];
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['testimonials', workspaceSlug] });
      void qc.invalidateQueries({ queryKey: ['billing-usage'] });
      setEditModal({ open: false, authorName: '', authorRole: '', authorCompany: '', rating: 5, content: '' });
      notify(editModal.id ? 'Testimonial updated' : 'Testimonial added');
    },
    onError: (err) => {
      notify(err instanceof ApiError ? err.message : 'Unable to save testimonial', 'error');
    },
  });

  const handleFetchSocialUrl = async () => {
    if (!socialPostUrl.trim()) return;
    setFetchingUrl(true);
    try {
      const meta = await api.fetchTestimonialFromUrl(socialPostUrl.trim());
      if (meta.authorName) setSocialAuthor(meta.authorName);
      if (meta.authorRole) setSocialRole(meta.authorRole);
      if (meta.content) setSocialQuote(meta.content);
      if (meta.source === 'X / Twitter' || meta.source === 'LinkedIn' || meta.source === 'G2' || meta.source === 'Trustpilot' || meta.source === 'Product Hunt') {
        setSocialSource(meta.source);
      }
      notify(`Extracted metadata from ${meta.source}`);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Could not fetch URL metadata — enter fields below', 'error');
    } finally {
      setFetchingUrl(false);
    }
  };

  const handleSelectLayout = (layoutId: TestimonialLayoutVariant) => {
    setTestimonialLayout(layoutId);
    void api
      .saveBrandKit({ ...brandKit, defaultTestimonialLayout: layoutId })
      .then((saved) => {
        qc.setQueryData(['brand-kit', saved.workspaceId], saved);
      })
      .catch(() => undefined);
  };

  const parsedCsvPreview = parseCsvRows(csvText).map((r) => ({
    authorName: r.author_name || r.name || '',
    authorRole: r.role || r.author_role || '',
    authorCompany: r.company || r.author_company || '',
    rating: Math.max(1, Math.min(5, Number(r.rating) || 5)),
    content: r.content || r.quote || '',
    status: 'approved' as const,
  }));

  const handleCsvFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
  };

  const q = searchQuery.trim().toLowerCase();
  const filtered = testimonials.filter((t) => {
    const matchesTab = filter === 'all' ? true : t.status === filter;
    if (!matchesTab) return false;
    if (!q) return true;
    return (
      t.authorName.toLowerCase().includes(q) ||
      t.authorCompany.toLowerCase().includes(q) ||
      t.content.toLowerCase().includes(q)
    );
  });
  const approvedList = testimonials.filter((t) => t.status === 'approved');
  const currentSpotlight = approvedList[spotlightIdx % Math.max(1, approvedList.length)];
  const currentLayoutMeta =
    LAYOUT_VARIANTS.find((v) => v.id === testimonialLayout) ?? LAYOUT_VARIANTS[0];

  const collectorUrl = `${window.location.origin}/collect/${workspaceSlug}`;

  const handleCopyCollector = async () => {
    await navigator.clipboard.writeText(collectorUrl);
    setCopiedLink(true);
    notify('Collector link copied to clipboard');
    setTimeout(() => setCopiedLink(false), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col gap-3 rounded-lg border border-[#27272A] bg-[#111113] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-zinc-100">Customer Testimonials</h2>
          <p className="text-xs text-zinc-400">
            Collect text or 30-second video reviews, approve submissions, and publish to your site.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setEditModal({
                open: true,
                authorName: '',
                authorRole: '',
                authorCompany: '',
                rating: 5,
                content: '',
              })
            }
            className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Review
          </button>

          <button
            type="button"
            onClick={() => setSocialImportOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
          >
            <Link2 className="h-3.5 w-3.5" />
            Import Social / G2
          </button>

          <button
            type="button"
            onClick={() => setCsvModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
          >
            <Upload className="h-3.5 w-3.5" />
            Import CSV
          </button>

          <button
            type="button"
            onClick={handleCopyCollector}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
          >
            {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedLink ? 'Copied Link' : 'Copy Collector Link'}
          </button>

          <button
            type="button"
            onClick={() => onOpenCollectPage(workspaceSlug)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open Collector
          </button>

          <button
            type="button"
            onClick={() => onOpenEmbed(workspaceSlug, testimonialLayout)}
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-white"
            style={{ backgroundColor: brandKit.primaryColor }}
          >
            <Code2 className="h-3.5 w-3.5" />
            Embed Widget
          </button>
        </div>
      </div>

      {/* Approval Table */}
      <section className="rounded-lg border border-[#27272A] bg-[#111113]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#27272A] px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-sm font-medium text-zinc-100">Moderation Queue</h3>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search reviews..."
                className="w-44 rounded-md border border-[#27272A] bg-[#0A0A0B] py-1 pl-8 pr-2.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none sm:w-56"
              />
            </div>
          </div>
          <div className="flex items-center gap-1 rounded-md border border-[#27272A] bg-[#0A0A0B] p-0.5 text-xs">
            {(['all', 'pending', 'approved'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded px-2.5 py-1 capitalize transition ${
                  filter === tab ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-[#27272A] bg-[#0A0A0B] text-zinc-400">
              <tr>
                <th className="px-4 py-2.5 font-medium">Customer</th>
                <th className="px-4 py-2.5 font-medium">Rating</th>
                <th className="px-4 py-2.5 font-medium">Review</th>
                <th className="px-4 py-2.5 font-medium">Format</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#27272A]">
              {isLoading ? (
                <>
                  <TableRowSkeleton cols={6} />
                  <TableRowSkeleton cols={6} />
                  <TableRowSkeleton cols={6} />
                </>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-zinc-500">
                    No testimonials in this view.
                  </td>
                </tr>
              ) : (
                filtered.map((t) => (
                  <tr key={t.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <div className="font-medium text-zinc-100">{t.authorName}</div>
                      <div className="text-[11px] text-zinc-500">
                        {t.authorRole}
                        {t.authorCompany ? ` · ${t.authorCompany}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-0.5 text-amber-400">
                        {Array.from({ length: t.rating }).map((_, idx) => (
                          <Star key={idx} className="h-3.5 w-3.5 fill-amber-400" />
                        ))}
                      </div>
                    </td>
                    <td className="max-w-md px-4 py-3 text-zinc-300">
                      <p className="line-clamp-2">{t.content}</p>
                    </td>
                    <td className="px-4 py-3">
                      {t.videoUrl ? (
                        <video
                          src={t.videoUrl}
                          controls
                          preload="metadata"
                          className="h-12 w-20 rounded border border-[#27272A] bg-black object-cover"
                        />
                      ) : t.videoR2Key ? (
                        <span className="inline-flex items-center gap-1 rounded border border-[#27272A] bg-[#0A0A0B] px-2 py-0.5 text-[11px] text-zinc-200">
                          <Video className="h-3 w-3" />
                          Video
                        </span>
                      ) : (
                        <span className="text-[11px] text-zinc-500">Text</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded px-2 py-0.5 text-[11px] font-medium capitalize ${
                          t.status === 'approved'
                            ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                            : 'border border-amber-500/30 bg-amber-500/10 text-amber-300'
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            statusMutation.mutate({
                              id: t.id,
                              status: t.status === 'approved' ? 'pending' : 'approved',
                            })
                          }
                          className="rounded border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:border-zinc-500"
                        >
                          {t.status === 'approved' ? 'Move to Pending' : 'Approve'}
                        </button>
                        <button
                          type="button"
                          aria-label={`Edit ${t.authorName}`}
                          onClick={() =>
                            setEditModal({
                              open: true,
                              id: t.id,
                              authorName: t.authorName,
                              authorRole: t.authorRole,
                              authorCompany: t.authorCompany,
                              rating: t.rating,
                              content: t.content,
                            })
                          }
                          className="rounded border border-[#27272A] bg-[#0A0A0B] p-1.5 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${t.authorName}`}
                          onClick={() => deleteMutation.mutate(t.id)}
                          className="rounded border border-[#27272A] bg-[#0A0A0B] p-1.5 text-zinc-400 hover:border-rose-500/50 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Live 5-Variant Layout Previewer */}
      <section className="rounded-lg border border-[#27272A] bg-[#111113] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#27272A] pb-3">
          <div>
            <h3 className="text-sm font-medium text-zinc-100">Wall of Love Preview</h3>
            <p className="text-xs text-zinc-500">
              Showing {approvedList.length} approved testimonials in {currentLayoutMeta.label} layout
            </p>
          </div>

          <div className="w-52">
            <FloatingMenu
              matchWidth
              trigger={() => (
                <button
                  type="button"
                  className="flex w-full items-center justify-between rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-1.5 text-xs font-medium text-zinc-100 hover:border-zinc-500"
                >
                  <span>Layout: {currentLayoutMeta.label}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
                </button>
              )}
            >
              {({ close }) => (
                <div className="space-y-0.5">
                  {LAYOUT_VARIANTS.map((variant) => (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => {
                        handleSelectLayout(variant.id);
                        close();
                      }}
                      className={`flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs ${
                        testimonialLayout === variant.id
                          ? 'bg-zinc-800 text-white'
                          : 'text-zinc-300 hover:bg-zinc-800/60'
                      }`}
                    >
                      <span>{variant.label}</span>
                      {testimonialLayout === variant.id && <Check className="h-3.5 w-3.5" />}
                    </button>
                  ))}
                </div>
              )}
            </FloatingMenu>
          </div>
        </div>

        {/* Variant 1: Bento Grid */}
        {testimonialLayout === 'bento' && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {approvedList.map((t, idx) => (
              <article
                key={t.id}
                className={`flex flex-col justify-between rounded-md border border-[#27272A] bg-[#0A0A0B] p-4 ${
                  idx === 0 ? 'md:col-span-2' : ''
                }`}
              >
                <div>
                  <div className="flex gap-0.5 text-amber-400">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
                    ))}
                  </div>
                  {t.videoUrl && (
                    <video
                      src={t.videoUrl}
                      controls
                      preload="metadata"
                      className="mt-2.5 h-36 w-full rounded border border-[#27272A] bg-black object-cover"
                    />
                  )}
                  <p className="mt-3 text-sm leading-relaxed text-zinc-200">“{t.content}”</p>
                </div>
                <div className="mt-4 border-t border-[#27272A] pt-3">
                  <div className="text-xs font-semibold text-white">{t.authorName}</div>
                  <div className="text-[11px] text-zinc-500">
                    {t.authorRole} · {t.authorCompany}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Variant 2: Marquee */}
        {testimonialLayout === 'marquee' && (
          <div className="flex gap-3 overflow-x-auto pb-2">
            {approvedList.map((t) => (
              <article
                key={t.id}
                className="w-72 shrink-0 rounded-md border border-[#27272A] bg-[#0A0A0B] p-4"
              >
                <p className="text-xs leading-relaxed text-zinc-200">“{t.content}”</p>
                <div className="mt-3 text-xs font-semibold text-white">{t.authorName}</div>
                <div className="text-[11px] text-zinc-500">{t.authorCompany}</div>
              </article>
            ))}
          </div>
        )}

        {/* Variant 3: Masonry */}
        {testimonialLayout === 'masonry' && (
          <div className="columns-1 gap-3 space-y-3 sm:columns-2 lg:columns-3">
            {approvedList.map((t) => (
              <article
                key={t.id}
                className="break-inside-avoid rounded-md border border-[#27272A] bg-[#0A0A0B] p-4"
              >
                <div className="flex gap-0.5 text-amber-400">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} className="h-3 w-3 fill-amber-400" />
                  ))}
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-zinc-200">“{t.content}”</p>
                <div className="mt-3 text-xs font-medium text-white">{t.authorName}</div>
                <div className="text-[11px] text-zinc-500">
                  {t.authorRole} · {t.authorCompany}
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Variant 4: Spotlight Carousel */}
        {testimonialLayout === 'carousel' && currentSpotlight && (
          <div className="rounded-md border border-[#27272A] bg-[#0A0A0B] p-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex gap-0.5 text-amber-400">
                {Array.from({ length: currentSpotlight.rating }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-amber-400" />
                ))}
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setSpotlightIdx((i) => (i - 1 + approvedList.length) % approvedList.length)
                  }
                  className="rounded border border-[#27272A] p-1.5 text-zinc-300 hover:border-zinc-500"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSpotlightIdx((i) => (i + 1) % approvedList.length)}
                  className="rounded border border-[#27272A] p-1.5 text-zinc-300 hover:border-zinc-500"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
            <blockquote className="mt-4 text-base font-medium leading-relaxed text-zinc-100">
              “{currentSpotlight.content}”
            </blockquote>
            <div className="mt-4 text-xs font-semibold text-white">
              {currentSpotlight.authorName} —{' '}
              <span className="font-normal text-zinc-400">
                {currentSpotlight.authorRole}, {currentSpotlight.authorCompany}
              </span>
            </div>
          </div>
        )}

        {/* Variant 5: Minimal Cards */}
        {testimonialLayout === 'minimal' && (
          <div className="responsive-studio-grid">
            {approvedList.map((t) => (
              <article
                key={t.id}
                className="rounded-md border border-[#27272A] bg-[#0A0A0B] p-4"
              >
                <p className="text-xs leading-relaxed text-zinc-300">{t.content}</p>
                <div className="mt-3 flex items-center justify-between text-[11px]">
                  <span className="font-medium text-white">{t.authorName}</span>
                  <span className="text-zinc-500">{t.authorCompany}</span>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Variant 6: FOMO Toast */}
        {testimonialLayout === 'fomo' && currentSpotlight && (
          <div className="relative min-h-[200px] rounded-md border border-[#27272A] bg-[#0A0A0B] p-5">
            <div className="text-xs text-zinc-500">
              Host page preview — cycles approved reviews every 6 seconds in the bottom-left
              corner
            </div>
            <div className="mt-8 max-w-sm rounded-md border border-[#27272A] bg-[#111113] p-4 shadow-xl">
              <div className="flex items-center justify-between">
                <div className="flex gap-0.5 text-amber-400">
                  {Array.from({ length: currentSpotlight.rating }).map((_, i) => (
                    <Star key={i} className="h-3 w-3 fill-amber-400" />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSpotlightIdx((i) => (i + 1) % Math.max(1, approvedList.length))
                  }
                  className="text-[11px] text-zinc-400 hover:text-white"
                >
                  Next toast
                </button>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-zinc-200">
                “{currentSpotlight.content}”
              </p>
              <div className="mt-2 text-[11px] text-zinc-400">
                <span className="font-semibold text-white">{currentSpotlight.authorName}</span> ·{' '}
                {currentSpotlight.authorCompany || currentSpotlight.authorRole}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Add / Edit Testimonial Modal */}
      {editModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-lg border border-[#27272A] bg-[#111113] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#27272A] pb-3">
              <h3 className="text-sm font-semibold text-white">
                {editModal.id ? 'Edit Testimonial' : 'Add Customer Testimonial'}
              </h3>
              <button
                type="button"
                onClick={() => setEditModal((s) => ({ ...s, open: false }))}
                className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-400">Author Name</label>
                  <input
                    type="text"
                    value={editModal.authorName}
                    onChange={(e) => setEditModal((s) => ({ ...s, authorName: e.target.value }))}
                    placeholder="Elena Vance"
                    className="w-full rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-400">Role</label>
                  <input
                    type="text"
                    value={editModal.authorRole}
                    onChange={(e) => setEditModal((s) => ({ ...s, authorRole: e.target.value }))}
                    placeholder="VP Growth"
                    className="w-full rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-400">Company</label>
                  <input
                    type="text"
                    value={editModal.authorCompany}
                    onChange={(e) => setEditModal((s) => ({ ...s, authorCompany: e.target.value }))}
                    placeholder="Northstar Cloud"
                    className="w-full rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-400">Star Rating</label>
                  <div className="flex items-center gap-1 pt-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setEditModal((s) => ({ ...s, rating: star }))}
                        aria-label={`Set ${star} stars`}
                      >
                        <Star
                          className={`h-4 w-4 ${
                            star <= editModal.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-zinc-600'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-400">Testimonial Quote</label>
                <textarea
                  rows={4}
                  value={editModal.content}
                  onChange={(e) => setEditModal((s) => ({ ...s, content: e.target.value }))}
                  placeholder="Write customer feedback..."
                  className="w-full rounded-md border border-[#27272A] bg-[#0A0A0B] p-3 text-xs text-white"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditModal((s) => ({ ...s, open: false }))}
                className="rounded-md border border-[#27272A] px-3.5 py-1.5 text-xs text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saveEditMutation.isPending || !editModal.authorName.trim() || !editModal.content.trim()}
                onClick={() => saveEditMutation.mutate()}
                className="rounded-md px-3.5 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                style={{ backgroundColor: brandKit.primaryColor }}
              >
                {saveEditMutation.isPending ? 'Saving...' : editModal.id ? 'Update Review' : 'Add Review'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Social / Review URL Import Modal */}
      {socialImportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-lg border border-[#27272A] bg-[#111113] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#27272A] pb-3">
              <h3 className="text-sm font-semibold text-white">
                Import Review from Social / Review Site
              </h3>
              <button
                type="button"
                onClick={() => setSocialImportOpen(false)}
                className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
                  Source Platform
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(['G2', 'Trustpilot', 'X / Twitter', 'LinkedIn', 'Product Hunt'] as const).map((src) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setSocialSource(src)}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                        socialSource === src
                          ? 'border-zinc-400 bg-zinc-800 text-white'
                          : 'border-[#27272A] bg-[#0A0A0B] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {src}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                  Review or Post URL
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={socialPostUrl}
                    onChange={(e) => setSocialPostUrl(e.target.value)}
                    placeholder="https://x.com/founder/status/... or G2 URL"
                    className="flex-1 rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="button"
                    disabled={fetchingUrl || !socialPostUrl.trim()}
                    onClick={() => void handleFetchSocialUrl()}
                    className="shrink-0 rounded-md border border-[#27272A] bg-zinc-100 px-3 py-2 text-xs font-medium text-zinc-950 hover:bg-white disabled:opacity-50"
                  >
                    {fetchingUrl ? 'Fetching...' : 'Auto-Fetch'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                    Author Name
                  </label>
                  <input
                    type="text"
                    value={socialAuthor}
                    onChange={(e) => setSocialAuthor(e.target.value)}
                    placeholder="Jordan Patel"
                    className="w-full rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                    Role / Handle
                  </label>
                  <input
                    type="text"
                    value={socialRole}
                    onChange={(e) => setSocialRole(e.target.value)}
                    placeholder="VP Growth"
                    className="w-full rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                  Review / Post Quote
                </label>
                <textarea
                  rows={3}
                  value={socialQuote}
                  onChange={(e) => setSocialQuote(e.target.value)}
                  placeholder="Paste the exact review or post copy to sync into your Wall of Love..."
                  className="w-full rounded-md border border-[#27272A] bg-[#0A0A0B] p-3 text-xs text-white"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSocialImportOpen(false)}
                className="rounded-md border border-[#27272A] px-3.5 py-1.5 text-xs text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={bulkMutation.isPending || !socialAuthor.trim() || !socialQuote.trim()}
                onClick={() =>
                  bulkMutation.mutate([
                    {
                      authorName: socialAuthor.trim(),
                      authorRole: socialRole.trim() || 'Verified Reviewer',
                      authorCompany: `${socialSource}${socialPostUrl ? ' · Verified Link' : ''}`,
                      rating: 5,
                      content: socialQuote.trim(),
                      status: 'approved',
                    },
                  ])
                }
                className="rounded-md px-3.5 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                style={{ backgroundColor: brandKit.primaryColor }}
              >
                {bulkMutation.isPending ? 'Importing...' : `Import ${socialSource} Review`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CSV Bulk Import Modal */}
      {csvModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-lg border border-[#27272A] bg-[#111113] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#27272A] pb-3">
              <h3 className="text-sm font-semibold text-white">Import Testimonials from CSV</h3>
              <button
                type="button"
                onClick={() => setCsvModalOpen(false)}
                className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
                <span>Columns: author_name, role, company, rating, content</span>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1 text-zinc-200 hover:border-zinc-500">
                  <Upload className="h-3.5 w-3.5" />
                  Choose .csv file
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleCsvFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <textarea
                rows={6}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="w-full rounded-md border border-[#27272A] bg-[#0A0A0B] p-3 font-mono text-xs text-zinc-200"
              />

              <div className="text-xs text-zinc-400">
                Detected{' '}
                <span className="font-semibold text-white">
                  {parsedCsvPreview.filter((r) => r.authorName && r.content).length}
                </span>{' '}
                valid rows ready to import.
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCsvModalOpen(false)}
                className="rounded-md border border-[#27272A] px-3.5 py-1.5 text-xs text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  bulkMutation.isPending ||
                  parsedCsvPreview.filter((r) => r.authorName && r.content).length === 0
                }
                onClick={() =>
                  bulkMutation.mutate(
                    parsedCsvPreview.filter((r) => r.authorName && r.content),
                  )
                }
                className="rounded-md px-3.5 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                style={{ backgroundColor: brandKit.primaryColor }}
              >
                {bulkMutation.isPending ? 'Importing...' : 'Import Rows'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
