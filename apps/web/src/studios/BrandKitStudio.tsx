import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Globe, Image as ImageIcon, Plus, Trash2, Type, Upload, Users } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { useToast } from '../components/ToastProvider';
import {
  applyBrandKitCssVars,
  useSaveBrandKit,
  useScrapeBrandKit,
} from '../providers/BrandThemeProvider';
import { useStudioStore } from '../store/studioStore';
import type { BrandKit } from '../types/showcraft';

interface BrandKitStudioProps {
  brandKit: BrandKit;
  saveSignal: number;
}

const FONT_OPTIONS = [
  'Plus Jakarta Sans',
  'Space Grotesk',
  'Playfair Display',
  'Inter',
];

export default function BrandKitStudio({ brandKit, saveSignal }: BrandKitStudioProps) {
  const { notify } = useToast();
  const qc = useQueryClient();
  const [draft, setDraft] = useState<BrandKit>(brandKit);
  const [scrapeUrl, setScrapeUrl] = useState(brandKit.websiteUrl || 'https://stripe.com');
  const [logoStatus, setLogoStatus] = useState('');
  const setBrandKitDirty = useStudioStore((s) => s.setBrandKitDirty);
  const activeWorkspaceId = useStudioStore((s) => s.activeWorkspaceId);
  const setActiveWorkspaceId = useStudioStore((s) => s.setActiveWorkspaceId);

  const [newWsName, setNewWsName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [customDomain, setCustomDomain] = useState('');

  const { data: session } = useQuery({
    queryKey: ['auth-session'],
    queryFn: api.getSession,
  });
  const activeWorkspace =
    session?.workspaces.find((w) => w.id === activeWorkspaceId) ?? session?.workspace;

  useEffect(() => {
    setCustomDomain(activeWorkspace?.customDomain ?? '');
  }, [activeWorkspace?.id, activeWorkspace?.customDomain]);

  const { data: members = [] } = useQuery({
    queryKey: ['workspace-members', activeWorkspaceId],
    queryFn: api.listWorkspaceMembers,
    enabled: Boolean(activeWorkspaceId),
  });

  const createWorkspaceMutation = useMutation({
    mutationFn: api.createWorkspace,
    onSuccess: (ws) => {
      void qc.invalidateQueries({ queryKey: ['auth-session'] });
      void qc.invalidateQueries({ queryKey: ['billing-usage'] });
      setActiveWorkspaceId(ws.id);
      setNewWsName('');
      notify(`Created workspace ${ws.name}`);
    },
    onError: (err) => {
      notify(err instanceof ApiError ? err.message : 'Unable to create workspace', 'error');
    },
  });

  const updateWorkspaceMutation = useMutation({
    mutationFn: api.updateCurrentWorkspace,
    onSuccess: (ws) => {
      void qc.invalidateQueries({ queryKey: ['auth-session'] });
      notify(`Updated workspace settings for ${ws.name}`);
    },
    onError: (err) => {
      notify(err instanceof ApiError ? err.message : 'Unable to update workspace', 'error');
    },
  });

  const verifyDomainMutation = useMutation({
    mutationFn: api.verifyCustomDomain,
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ['auth-session'] });
      if (res.domainVerified) {
        notify(`Verified CNAME for ${res.domain}`);
      } else {
        notify(
          `Point ${res.domain} CNAME to ${res.expectedTarget} (detected: ${res.cnameDetected || 'none'})`,
          'error',
        );
      }
    },
    onError: (err) => {
      notify(err instanceof ApiError ? err.message : 'Unable to verify DNS CNAME', 'error');
    },
  });

  const inviteMutation = useMutation({
    mutationFn: (email: string) => api.inviteWorkspaceMember(email, 'editor'),
    onSuccess: (member) => {
      void qc.invalidateQueries({ queryKey: ['workspace-members', activeWorkspaceId] });
      void qc.invalidateQueries({ queryKey: ['billing-usage'] });
      setInviteEmail('');
      if (member.inviteUrl && typeof navigator !== 'undefined' && navigator.clipboard) {
        void navigator.clipboard.writeText(member.inviteUrl).catch(() => undefined);
        notify(`Invited ${member.email} · invite link copied`);
      } else {
        notify(`Invited ${member.email}`);
      }
    },
    onError: (err) => {
      notify(err instanceof ApiError ? err.message : 'Unable to invite member', 'error');
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: api.removeWorkspaceMember,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['workspace-members', activeWorkspaceId] });
      void qc.invalidateQueries({ queryKey: ['billing-usage'] });
      notify('Member removed');
    },
    onError: (err) => {
      notify(err instanceof ApiError ? err.message : 'Unable to remove member', 'error');
    },
  });

  const saveMutation = useSaveBrandKit();
  const scrapeMutation = useScrapeBrandKit();

  useEffect(() => {
    setDraft(brandKit);
    if (brandKit.websiteUrl) {
      setScrapeUrl(brandKit.websiteUrl);
    }
    setBrandKitDirty(false);
  }, [brandKit, setBrandKitDirty]);

  // Triggered when the top-bar "Save Changes" button is clicked
  useEffect(() => {
    if (saveSignal > 0) {
      void saveMutation
        .mutateAsync(draft)
        .then(() => {
          setBrandKitDirty(false);
          notify('Brand Kit saved');
        })
        .catch((err) => {
          notify(err instanceof ApiError ? err.message : 'Failed to save Brand Kit', 'error');
        });
    }
  }, [saveSignal]);

  const updateField = <K extends keyof BrandKit>(key: K, value: BrandKit[K]) => {
    const next = { ...draft, [key]: value };
    setDraft(next);
    setBrandKitDirty(true);
    applyBrandKitCssVars(next);
  };

  const handleExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scrapeUrl.trim()) return;
    try {
      const extracted = await scrapeMutation.mutateAsync(scrapeUrl.trim());
      setDraft(extracted);
      setBrandKitDirty(false);
      applyBrandKitCssVars(extracted);
      notify('Brand identity imported from URL');
    } catch {
      notify('Could not extract from that URL', 'error');
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoStatus('Uploading logo...');
    try {
      const uploaded = await api.uploadFile(file, '3d_ar');
      updateField('logoUrl', uploaded.publicUrl);
      setLogoStatus('Logo uploaded');
      notify('Logo uploaded — click Save Changes to persist');
    } catch (err) {
      setLogoStatus('Upload failed');
      notify(err instanceof ApiError ? err.message : 'Logo upload failed', 'error');
    }
  };

  const brandHostname = draft.websiteUrl
    ? draft.websiteUrl.replace(/^https?:\/\//, '').split('/')[0]
    : 'Your Brand';

  return (
    <div className="space-y-6">
      {/* Flat Architectural URL Import Header */}
      <section className="rounded-lg border border-[#27272A] bg-[#111113] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <h2 className="text-base font-semibold tracking-tight text-zinc-100">
              Brand Identity
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Import your website colors, typography, and logo or configure them manually below.
            </p>
          </div>

          <form
            onSubmit={handleExtract}
            className="flex w-full flex-col gap-2 sm:flex-row lg:max-w-md"
          >
            <div className="relative flex-1">
              <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={scrapeUrl}
                onChange={(e) => setScrapeUrl(e.target.value)}
                placeholder="https://company.com"
                className="w-full rounded-md border border-[#27272A] bg-[#0A0A0B] py-2 pl-9 pr-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={scrapeMutation.isPending}
              className="inline-flex shrink-0 items-center justify-center rounded-md border border-[#27272A] bg-zinc-100 px-3.5 py-2 text-xs font-medium text-zinc-950 transition hover:bg-white disabled:opacity-50"
            >
              {scrapeMutation.isPending ? 'Importing...' : 'Import from URL'}
            </button>
          </form>
        </div>

        {scrapeMutation.isError && (
          <p className="mt-3 text-xs text-amber-400">
            Unable to reach that website directly. You can configure colors and fonts manually below.
          </p>
        )}
      </section>

      {/* Clean 2-Column Form & Live Preview Layout */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left Column: Brand Controls */}
        <div className="space-y-5 rounded-lg border border-[#27272A] bg-[#111113] p-5 xl:col-span-6">
          <div className="flex items-center justify-between border-b border-[#27272A] pb-3">
            <h3 className="text-sm font-medium text-zinc-100">Colors &amp; Typography</h3>
            <button
              type="button"
              onClick={() =>
                void saveMutation
                  .mutateAsync(draft)
                  .then(() => {
                    setBrandKitDirty(false);
                    notify('Brand Kit saved');
                  })
                  .catch((err) =>
                    notify(err instanceof ApiError ? err.message : 'Save failed', 'error'),
                  )
              }
              disabled={saveMutation.isPending}
              className="rounded-md px-3 py-1.5 text-xs font-medium text-white transition hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: draft.primaryColor }}
            >
              {saveMutation.isPending ? 'Saving...' : 'Save Changes'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              { label: 'Primary Color', key: 'primaryColor' as const },
              { label: 'Secondary Color', key: 'secondaryColor' as const },
              { label: 'Surface Background', key: 'bgColor' as const },
              { label: 'Text Color', key: 'textColor' as const },
            ].map((item) => (
              <div
                key={item.key}
                className="rounded-md border border-[#27272A] bg-[#0A0A0B] p-3"
              >
                <label className="block text-xs font-medium text-zinc-400">
                  {item.label}
                </label>
                <div className="mt-2 flex items-center gap-2.5">
                  <input
                    type="color"
                    value={draft[item.key]}
                    onChange={(e) => updateField(item.key, e.target.value.toUpperCase())}
                    className="h-7 w-9 shrink-0 cursor-pointer rounded border border-[#27272A] bg-transparent"
                  />
                  <input
                    type="text"
                    value={draft[item.key]}
                    onChange={(e) => updateField(item.key, e.target.value)}
                    className="w-full min-w-0 rounded border border-[#27272A] bg-[#111113] px-2.5 py-1 font-mono text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-md border border-[#27272A] bg-[#0A0A0B] p-3">
              <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                <Type className="h-3.5 w-3.5" />
                Heading Font
              </label>
              <select
                value={draft.headingFont}
                onChange={(e) => updateField('headingFont', e.target.value)}
                className="mt-2 w-full rounded border border-[#27272A] bg-[#111113] px-2.5 py-1.5 text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none"
              >
                {!FONT_OPTIONS.includes(draft.headingFont) && (
                  <option value={draft.headingFont}>{draft.headingFont}</option>
                )}
                {FONT_OPTIONS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-md border border-[#27272A] bg-[#0A0A0B] p-3">
              <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                <Type className="h-3.5 w-3.5" />
                Body Font
              </label>
              <select
                value={draft.bodyFont}
                onChange={(e) => updateField('bodyFont', e.target.value)}
                className="mt-2 w-full rounded border border-[#27272A] bg-[#111113] px-2.5 py-1.5 text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none"
              >
                {!FONT_OPTIONS.includes(draft.bodyFont) && (
                  <option value={draft.bodyFont}>{draft.bodyFont}</option>
                )}
                {FONT_OPTIONS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2 rounded-md border border-[#27272A] bg-[#0A0A0B] p-3">
            <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-400">
              <ImageIcon className="h-3.5 w-3.5" />
              Logo URL
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={draft.logoUrl}
                onChange={(e) => updateField('logoUrl', e.target.value)}
                placeholder="https://company.com/logo.svg"
                className="flex-1 rounded border border-[#27272A] bg-[#111113] px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
              />
              <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded border border-[#27272A] bg-[#111113] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500">
                <Upload className="h-3.5 w-3.5" />
                Upload Logo
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>
            </div>
            {logoStatus && <p className="text-[11px] text-zinc-400">{logoStatus}</p>}
          </div>
        </div>

        {/* Right Column: Clean Live Brand Preview */}
        <div className="flex flex-col justify-between rounded-lg border border-[#27272A] bg-[#111113] p-5 xl:col-span-6">
          <div>
            <div className="flex items-center justify-between border-b border-[#27272A] pb-3">
              <span className="text-sm font-medium text-zinc-100">Live Preview</span>
              <span className="text-xs text-zinc-500">
                {draft.headingFont} / {draft.bodyFont}
              </span>
            </div>

            <div
              className="mt-4 rounded-md border border-[#27272A] p-6"
              style={{
                backgroundColor: draft.bgColor,
                color: draft.textColor,
                fontFamily: `"${draft.bodyFont}", system-ui, sans-serif`,
              }}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {draft.logoUrl ? (
                    <img
                      src={draft.logoUrl}
                      alt="Brand logo"
                      className="h-9 w-9 rounded-md border border-white/10 bg-white/5 object-contain p-1"
                    />
                  ) : (
                    <div
                      className="flex h-9 w-9 items-center justify-center rounded-md text-xs font-bold text-white"
                      style={{ backgroundColor: draft.primaryColor }}
                    >
                      {brandHostname.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div
                      className="text-sm font-semibold"
                      style={{ fontFamily: `"${draft.headingFont}", system-ui, sans-serif` }}
                    >
                      {brandHostname}
                    </div>
                    <div className="text-xs opacity-65">Customer Experience Portal</div>
                  </div>
                </div>

                <span
                  className="rounded border px-2 py-0.5 text-[11px] font-medium"
                  style={{
                    borderColor: draft.secondaryColor,
                    color: draft.secondaryColor,
                  }}
                >
                  Verified
                </span>
              </div>

              <h4
                className="mt-6 text-xl font-semibold tracking-tight"
                style={{ fontFamily: `"${draft.headingFont}", system-ui, sans-serif` }}
              >
                Consistent customer proof across every touchpoint.
              </h4>

              <p className="mt-2 text-sm leading-relaxed opacity-75">
                Every testimonial wall, social creative, and interactive walkthrough automatically
                inherits your workspace typography and color palette.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <span
                  className="inline-flex items-center rounded-md px-3.5 py-2 text-xs font-medium text-white"
                  style={{ backgroundColor: draft.primaryColor }}
                >
                  Primary Button
                </span>
                <span
                  className="inline-flex items-center rounded-md border px-3.5 py-2 text-xs font-medium"
                  style={{
                    borderColor: draft.secondaryColor,
                    color: draft.secondaryColor,
                  }}
                >
                  Secondary Action
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { name: 'Primary', hex: draft.primaryColor },
              { name: 'Secondary', hex: draft.secondaryColor },
              { name: 'Background', hex: draft.bgColor },
              { name: 'Text', hex: draft.textColor },
            ].map((swatch) => (
              <div
                key={swatch.name}
                className="flex items-center gap-2 rounded-md border border-[#27272A] bg-[#0A0A0B] p-2"
              >
                <span
                  className="h-4 w-4 shrink-0 rounded-sm border border-white/15"
                  style={{ backgroundColor: swatch.hex }}
                />
                <div className="min-w-0">
                  <div className="truncate text-[10px] text-zinc-500">{swatch.name}</div>
                  <div className="truncate font-mono text-[11px] text-zinc-200">{swatch.hex}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Workspace, Custom Domain & Team Collaboration */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="space-y-4 rounded-lg border border-[#27272A] bg-[#111113] p-5 xl:col-span-6">
          <div className="border-b border-[#27272A] pb-3">
            <h3 className="text-sm font-medium text-zinc-100">Workspaces &amp; Custom Domain</h3>
            <p className="mt-0.5 text-xs text-zinc-400">
              Add additional client Brand Kits or configure your white-label embed domain (Ultimate).
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newWsName.trim()) return;
              createWorkspaceMutation.mutate(newWsName.trim());
            }}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <input
              type="text"
              value={newWsName}
              onChange={(e) => setNewWsName(e.target.value)}
              placeholder="New client workspace name..."
              className="flex-1 rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={createWorkspaceMutation.isPending}
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#27272A] bg-zinc-100 px-3 py-2 text-xs font-medium text-zinc-950 hover:bg-white disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Workspace
            </button>
          </form>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateWorkspaceMutation.mutate({ customDomain: customDomain.trim() });
            }}
            className="space-y-2"
          >
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={customDomain}
                onChange={(e) => setCustomDomain(e.target.value)}
                placeholder="showcase.yourdomain.com (Ultimate)"
                className="flex-1 rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={updateWorkspaceMutation.isPending}
                className="rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-2 text-xs font-medium text-zinc-200 hover:border-zinc-500 disabled:opacity-50"
              >
                Save Domain
              </button>
              {activeWorkspace?.customDomain && (
                <button
                  type="button"
                  disabled={verifyDomainMutation.isPending}
                  onClick={() => verifyDomainMutation.mutate()}
                  className="rounded-md border border-indigo-500/40 bg-indigo-500/15 px-3 py-2 text-xs font-medium text-indigo-300 hover:bg-indigo-500/25 disabled:opacity-50"
                >
                  {verifyDomainMutation.isPending ? 'Checking DNS...' : 'Verify DNS'}
                </button>
              )}
            </div>
            {activeWorkspace?.customDomain && (
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-zinc-500">
                  CNAME <code className="text-zinc-300">{activeWorkspace.customDomain}</code> →{' '}
                  <code className="text-zinc-300">cname.luvioiq.com</code>
                </span>
                <span
                  className={
                    activeWorkspace.domainVerified ? 'font-medium text-emerald-400' : 'text-amber-400'
                  }
                >
                  {activeWorkspace.domainVerified ? 'DNS Verified' : 'Pending DNS Verification'}
                </span>
              </div>
            )}
          </form>
        </section>

        <section className="space-y-4 rounded-lg border border-[#27272A] bg-[#111113] p-5 xl:col-span-6">
          <div className="flex items-center justify-between border-b border-[#27272A] pb-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-zinc-400" />
              <h3 className="text-sm font-medium text-zinc-100">Team Members</h3>
            </div>
            <span className="text-xs text-zinc-500">{members.length} seat(s)</span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!inviteEmail.trim()) return;
              inviteMutation.mutate(inviteEmail.trim());
            }}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="teammate@company.com"
              className="flex-1 rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={inviteMutation.isPending}
              className="rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-2 text-xs font-medium text-zinc-100 hover:border-zinc-500 disabled:opacity-50"
            >
              Invite Member
            </button>
          </form>

          <div className="space-y-1.5">
            {members.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between rounded-md border border-[#27272A] bg-[#0A0A0B] px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-medium text-zinc-100">{m.email}</span>
                  <span className="ml-2 text-[11px] capitalize text-zinc-500">
                    {m.role} · {m.status}
                  </span>
                </div>
                {m.role !== 'owner' && (
                  <button
                    type="button"
                    onClick={() => removeMemberMutation.mutate(m.id)}
                    className="text-zinc-500 hover:text-rose-400"
                    aria-label={`Remove ${m.email}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
