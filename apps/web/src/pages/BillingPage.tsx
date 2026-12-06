import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BarChart3, Check, Clock, CreditCard, ExternalLink } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { useToast } from '../components/ToastProvider';
import { useStudioStore } from '../store/studioStore';
import type { BrandKit, CheckoutResponse, PlanTier } from '../types/showcraft';

interface BillingPageProps {
  brandKit: BrandKit;
}

const PLANS: Array<{
  id: PlanTier;
  name: string;
  description: string;
  monthlyUsd: string;
  annualUsd: string;
  features: string[];
}> = [
  {
    id: 'free',
    name: 'Starter',
    description: 'For solo founders starting with a 3-day free trial.',
    monthlyUsd: '$25',
    annualUsd: '$19',
    features: [
      'Up to 25 testimonials & 50-row CSV import',
      '3 product tours (5 GIFs / mo)',
      '2 3D showcases (2 finish swatches)',
      '15 social carousels & 5 MP4 reels / mo',
      'Includes Powered by LuvioIQ badge',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    description: 'For growing marketing, SaaS, and e-commerce teams.',
    monthlyUsd: '$39',
    annualUsd: '$29',
    features: [
      'Unlimited testimonials, CSV import & FOMO Toast',
      '15 product tours + Privacy Blur & Unlimited GIFs',
      '12 3D & AR models + Scan-to-AR QR codes',
      'Unlimited social carousels & Bulk CSV ZIPs',
      'Remove LuvioIQ branding · 3 Brand Kits',
    ],
  },
  {
    id: 'agency',
    name: 'Ultimate',
    description: 'All tools unlimited for high-volume & multi-brand teams.',
    monthlyUsd: '$69',
    annualUsd: '$45',
    features: [
      'Unlimited product tours & 3D & AR models',
      'Unlimited 9:16 HD MP4 video reel exports',
      'Unlimited Brand Kits & team seats',
      'White-label embeds (No LuvioIQ badge)',
      'Custom domain embeds & VIP support queue',
    ],
  },
];

function formatLimit(limit: number): string {
  return limit < 0 ? 'Unlimited' : String(limit);
}

function usagePercent(used: number, limit: number): number {
  if (limit < 0) return Math.min(100, Math.max(8, used * 8));
  if (limit === 0) return 100;
  return Math.min(100, Math.round((used / limit) * 100));
}

export default function BillingPage({ brandKit }: BillingPageProps) {
  const { notify } = useToast();
  const qc = useQueryClient();
  const activeWorkspaceId = useStudioStore((s) => s.activeWorkspaceId);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');
  const [pendingPlan, setPendingPlan] = useState<PlanTier | null>(null);
  const [checkoutInfo, setCheckoutInfo] = useState<CheckoutResponse | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('luvioiq_pending_checkout');
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        plan?: PlanTier;
        cycle?: 'monthly' | 'annual';
      };
      if (parsed.cycle === 'monthly' || parsed.cycle === 'annual') setBillingCycle(parsed.cycle);
      if (parsed.plan) setPendingPlan(parsed.plan);
    } catch {
      // ignore storage errors
    }
  }, []);

  const { data: usage, isLoading } = useQuery({
    queryKey: ['billing-usage', activeWorkspaceId],
    queryFn: api.getBillingUsage,
  });

  const { data: analytics } = useQuery({
    queryKey: ['analytics-summary', activeWorkspaceId],
    queryFn: api.getAnalyticsSummary,
  });

  const cancelMutation = useMutation({
    mutationFn: api.cancelSubscription,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['billing-usage', activeWorkspaceId] });
      void qc.invalidateQueries({ queryKey: ['auth-session'] });
      notify('Subscription canceled cleanly');
    },
    onError: (err) => {
      notify(err instanceof ApiError ? err.message : 'Unable to cancel subscription', 'error');
    },
  });

  const checkoutMutation = useMutation({
    mutationFn: ({ plan }: { plan: PlanTier }) =>
      api.createCheckout(plan, 'USD', billingCycle),
    onSuccess: (res) => {
      setCheckoutInfo(res);
      setPendingPlan(null);
      try {
        sessionStorage.removeItem('luvioiq_pending_checkout');
      } catch {
        // ignore
      }
      notify(`Checkout session initialized via ${res.provider}`);
      if (res.mode === 'live' && res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
      }
    },
    onError: (err) => {
      notify(err instanceof ApiError ? err.message : 'Checkout initialization failed', 'error');
    },
  });

  const currentPlan = usage?.planTier ?? 'free';

  return (
    <div className="space-y-6">
      {pendingPlan && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-indigo-500/40 bg-indigo-500/10 p-4 text-xs">
          <div className="text-indigo-200">
            Ready to start your <strong>3-day free trial</strong> on the{' '}
            <strong className="capitalize">{pendingPlan === 'free' ? 'Starter' : pendingPlan === 'agency' ? 'Ultimate' : 'Pro'}</strong>{' '}
            plan ({billingCycle}, USD).
          </div>
          <button
            type="button"
            onClick={() => checkoutMutation.mutate({ plan: pendingPlan })}
            className="rounded-md bg-[#5B5FEF] px-3.5 py-1.5 font-semibold text-white hover:bg-[#4F46E5]"
          >
            Continue to Trial Checkout
          </button>
        </div>
      )}
      {/* Header + Billing Cycle Toggle */}
      <section className="flex flex-col gap-4 rounded-lg border border-[#27272A] bg-[#111113] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-zinc-100">Billing &amp; Plan Usage</h2>
          <p className="mt-1 text-sm text-zinc-400">
            All plans include a 3-day free trial billed in USD. Switch billing cycle below.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-md border border-[#27272A] bg-[#0A0A0B] p-1 text-xs">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`rounded px-3 py-1.5 font-medium transition ${
                billingCycle === 'monthly'
                  ? 'bg-zinc-800 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('annual')}
              className={`rounded px-3 py-1.5 font-medium transition ${
                billingCycle === 'annual'
                  ? 'bg-zinc-800 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Annual
            </button>
          </div>
        </div>
      </section>

      {/* Usage Meters */}
      <section className="rounded-lg border border-[#27272A] bg-[#111113] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272A] pb-3">
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-medium text-zinc-100">Current Usage &amp; Trial</span>
            {usage?.trialActive && (
              <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-medium text-indigo-300">
                <Clock className="h-3 w-3" />
                3-Day Free Trial · {usage.trialDaysRemaining ?? 3} day(s) remaining
              </span>
            )}
            {usage?.trialExpired && (
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-medium text-rose-300">
                Trial Expired · Upgrade Below
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {usage?.subscription?.status === 'active' && (
              <button
                type="button"
                disabled={cancelMutation.isPending}
                onClick={() => cancelMutation.mutate()}
                className="rounded border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-[11px] font-medium text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
              >
                {cancelMutation.isPending ? 'Canceling...' : 'Cancel Subscription'}
              </button>
            )}
            <span className="rounded border border-[#27272A] bg-[#0A0A0B] px-2.5 py-0.5 text-xs font-medium uppercase text-zinc-200">
              {currentPlan === 'free'
                ? 'Starter (Trial)'
                : currentPlan === 'agency'
                  ? 'Ultimate'
                  : 'Pro'}{' '}
              Plan
            </span>
          </div>
        </div>

        {isLoading || !usage ? (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-16 animate-pulse rounded-md border border-[#27272A] bg-[#0A0A0B]"
              />
            ))}
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: 'Testimonials',
                used: usage.testimonials,
                limit: usage.limits.maxTestimonials,
              },
              {
                label: 'Carousels / mo',
                used: usage.carouselsUsed,
                limit: usage.limits.maxCarouselsMonth,
              },
              {
                label: 'Product Tours',
                used: usage.productTours,
                limit: usage.limits.maxTours,
              },
              {
                label: '3D Showcases',
                used: usage.models3d,
                limit: usage.limits.max3dModels,
              },
            ].map((meter) => (
              <div
                key={meter.label}
                className="rounded-md border border-[#27272A] bg-[#0A0A0B] p-3.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400">{meter.label}</span>
                  <span className="font-mono text-zinc-200">
                    {meter.used} / {formatLimit(meter.limit)}
                  </span>
                </div>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${usagePercent(meter.used, meter.limit)}%`,
                      backgroundColor: brandKit.primaryColor,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Checkout Session Feedback Banner */}
      {checkoutInfo && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-4 text-xs text-emerald-200">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-emerald-400" />
            <span>
              Checkout initialized via{' '}
              <strong className="uppercase">{checkoutInfo.provider}</strong> ({checkoutInfo.mode}
              ):{' '}
              {checkoutInfo.checkoutUrl
                ? checkoutInfo.checkoutUrl
                : `Subscription ${checkoutInfo.subscriptionId}`}
            </span>
          </div>
          {checkoutInfo.checkoutUrl && (
            <a
              href={checkoutInfo.checkoutUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded border border-emerald-500/40 px-2.5 py-1 text-emerald-200 hover:bg-emerald-500/10"
            >
              Open Checkout
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}

      {/* Live Widget Analytics */}
      <section className="rounded-lg border border-[#27272A] bg-[#111113] p-5">
        <div className="flex items-center justify-between border-b border-[#27272A] pb-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-zinc-400" />
            <span className="text-sm font-medium text-zinc-100">Embedded Widget Analytics</span>
          </div>
          <span className="text-[11px] text-zinc-500">Live from embedded storefronts &amp; docs</span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { label: 'Widget Views', value: analytics?.totalViews ?? 0 },
            { label: 'Video Plays', value: analytics?.videoPlays ?? 0 },
            { label: 'Tour Completions', value: analytics?.tourCompletions ?? 0 },
            { label: '3D AR Opens', value: analytics?.arOpens ?? 0 },
            { label: 'CTA Clicks', value: analytics?.ctaClicks ?? 0 },
          ].map((stat) => (
            <div key={stat.label} className="rounded-md border border-[#27272A] bg-[#0A0A0B] p-3">
              <div className="text-[11px] text-zinc-400">{stat.label}</div>
              <div className="mt-1 font-mono text-lg font-bold text-white">{stat.value}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 3-Tier Plan Comparison */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {PLANS.map((plan) => {
          const isCurrent = currentPlan === plan.id;
          const price = billingCycle === 'annual' ? plan.annualUsd : plan.monthlyUsd;
          return (
            <div
              key={plan.id}
              className={`flex flex-col justify-between rounded-lg border p-5 ${
                plan.id === 'pro'
                  ? 'border-zinc-500 bg-[#111113]'
                  : 'border-[#27272A] bg-[#111113]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">{plan.name}</h3>
                  {isCurrent && (
                    <span className="rounded border border-[#27272A] bg-[#0A0A0B] px-2 py-0.5 text-[10px] font-medium text-zinc-300">
                      Current Plan
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-zinc-400">{plan.description}</p>

                <div className="mt-5 flex items-baseline gap-1">
                  <span className="text-3xl font-semibold tracking-tight text-white">
                    {price}
                  </span>
                  <span className="text-xs text-zinc-500">/ month</span>
                </div>

                <ul className="mt-5 space-y-2.5 border-t border-[#27272A] pt-4 text-xs text-zinc-300">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6">
                <button
                  type="button"
                  disabled={isCurrent || checkoutMutation.isPending}
                  onClick={() => checkoutMutation.mutate({ plan: plan.id })}
                  className="w-full rounded-md py-2 text-xs font-medium text-white transition hover:opacity-90 disabled:opacity-50"
                  style={{
                    backgroundColor: isCurrent ? '#27272A' : brandKit.primaryColor,
                  }}
                >
                  {isCurrent
                    ? 'Current Plan (Active)'
                    : checkoutMutation.isPending
                      ? 'Creating Checkout...'
                      : `Start 3-Day Trial · ${plan.name}`}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
