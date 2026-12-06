import { lazy, Suspense, useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Box,
  Check,
  ChevronDown,
  CreditCard,
  Film,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  MousePointerClick,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { api } from './api/client';
import { EmbedCodeModal } from './components/EmbedCodeModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FloatingMenu } from './components/FloatingPopover';
import { LuvioLogo, LuvioWordmark } from './components/ShowCraftLogo';
import { PageSkeleton, StudioSkeleton } from './components/Skeleton';
import { ToastProvider, useToast } from './components/ToastProvider';
import { BrandThemeProvider, useBrandKit } from './providers/BrandThemeProvider';
import { SitePreferencesProvider } from './providers/SitePreferencesProvider';
import { useStudioStore } from './store/studioStore';
import type {
  AuthResponse,
  StudioId,
  StudioRoute,
  TestimonialLayoutVariant,
} from './types/showcraft';

// Lazy-loaded Public Pages
const LandingPage = lazy(() => import('./pages/LandingPage'));
const PricingPage = lazy(() => import('./pages/PricingPage'));
const FeatureDetailPage = lazy(() => import('./pages/FeatureDetailPage'));
const SolutionsPage = lazy(() => import('./pages/SolutionsPage'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const CollectPage = lazy(() => import('./pages/CollectPage'));
const Public3DViewPage = lazy(() => import('./pages/Public3DViewPage'));
const PublicTourViewPage = lazy(() => import('./pages/PublicTourViewPage'));
const PublicVideoViewPage = lazy(() => import('./pages/PublicVideoViewPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

// Lazy-loaded Protected Studios
const WorkspaceOverview = lazy(() => import('./studios/WorkspaceOverview'));
const BrandKitStudio = lazy(() => import('./studios/BrandKitStudio'));
const TestimonialsStudio = lazy(() => import('./studios/TestimonialsStudio'));
const SocialStudio = lazy(() => import('./studios/SocialStudio'));
const ProductTourStudio = lazy(() => import('./studios/ProductTourStudio'));
const ThreeDARStudio = lazy(() => import('./studios/ThreeDARStudio'));
const VideoStudio = lazy(() => import('./studios/VideoStudio'));
const BillingPage = lazy(() => import('./pages/BillingPage'));

const APP_ROUTES: Array<{
  id: StudioRoute;
  path: string;
  label: string;
  icon: typeof Palette;
}> = [
  { id: 'overview', path: '/app/overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'brand_kit', path: '/app/brand-kit', label: 'Brand Kit', icon: Palette },
  { id: 'testimonial', path: '/app/testimonials', label: 'Testimonials', icon: MessageSquareQuote },
  { id: 'social_studio', path: '/app/social', label: 'Social Studio', icon: Layers },
  { id: 'product_tour', path: '/app/tours', label: 'Product Tours', icon: MousePointerClick },
  { id: '3d_ar', path: '/app/3d', label: '3D & AR', icon: Box },
  { id: 'video_studio', path: '/app/video', label: 'Video Studio', icon: Film },
  { id: 'billing', path: '/app/billing', label: 'Billing', icon: CreditCard },
];

function matchAppRoute(pathname: string): StudioRoute | null {
  if (pathname === '/app' || pathname === '/app/') return 'overview';
  if (pathname === '/settings/billing' || pathname === '/settings/billing/') return 'billing';
  const found = APP_ROUTES.find(
    (r) => pathname === r.path || pathname === `${r.path}/`,
  );
  return found ? found.id : null;
}

function matchPublicTourSlug(pathname: string): string | null {
  const m = pathname.match(/^\/view\/tour\/([^/]+)\/?$/);
  return m ? decodeURIComponent(m[1]) : null;
}

function matchPublicVideoId(pathname: string): string | null {
  const m = pathname.match(/^\/view\/video\/([^/]+)\/?$/);
  return m ? decodeURIComponent(m[1]) : null;
}

function matchCollectSlug(pathname: string): string | null {
  const m = pathname.match(/^\/collect\/([^/]+)\/?$/);
  return m ? decodeURIComponent(m[1]) : null;
}

function matchPublic3DSlug(pathname: string): string | null {
  const m = pathname.match(/^\/view\/3d\/([^/]+)\/?$/);
  return m ? decodeURIComponent(m[1]) : null;
}

function matchInviteToken(pathname: string): string | null {
  const m = pathname.match(/^\/invite\/([^/]+)\/?$/);
  return m ? decodeURIComponent(m[1]) : null;
}

function matchFeatureSlug(pathname: string): string | null {
  const m = pathname.match(/^\/features\/([^/]+)\/?$/);
  return m ? decodeURIComponent(m[1]) : null;
}

function matchSolutionSlug(pathname: string): string | null {
  const m = pathname.match(/^\/solutions\/([^/]+)\/?$/);
  return m ? decodeURIComponent(m[1]) : null;
}

function ProtectedWorkspaceApp({
  pathname,
  onNavigate,
  session,
}: {
  pathname: string;
  onNavigate: (path: string) => void;
  session: AuthResponse;
}) {
  const qc = useQueryClient();
  const { notify } = useToast();
  const {
    sidebarCollapsed,
    setSidebarCollapsed,
    activeWorkspaceId,
    setActiveWorkspaceId,
    brandKitDirty,
  } = useStudioStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [saveSignal, setSaveSignal] = useState(0);
  const [embedModal, setEmbedModal] = useState<{
    open: boolean;
    slug: string;
    studioType: StudioId;
    layout: TestimonialLayoutVariant;
  }>({ open: false, slug: 'luvioiq-hq', studioType: 'testimonial', layout: 'bento' });

  useEffect(() => {
    if (
      session.workspace.id &&
      !session.workspaces.some((w) => w.id === activeWorkspaceId)
    ) {
      setActiveWorkspaceId(session.workspace.id);
    }
  }, [session, activeWorkspaceId, setActiveWorkspaceId]);

  const { data: brandKit } = useBrandKit();
  const { data: billingUsage } = useQuery({
    queryKey: ['billing-usage', activeWorkspaceId],
    queryFn: api.getBillingUsage,
    staleTime: 30_000,
  });

  const activeRoute = matchAppRoute(pathname) ?? 'overview';
  const activeMeta = APP_ROUTES.find((r) => r.id === activeRoute) ?? APP_ROUTES[0];
  const activeWorkspace =
    session.workspaces.find((w) => w.id === activeWorkspaceId) ?? session.workspace;
  const workspaceSlug = activeWorkspace.slug;

  const openEmbed = (
    slug: string,
    studioType: StudioId,
    layout: TestimonialLayoutVariant = 'bento',
  ) => {
    setEmbedModal({ open: true, slug, studioType, layout });
  };

  const handleLogout = async () => {
    await api.logout();
    qc.setQueryData(['auth-session'], null);
    notify('Signed out');
    onNavigate('/login');
  };

  const SidebarContent = ({ mobile = false }: { mobile?: boolean }) => (
    <div className="flex h-full flex-col justify-between p-3">
      <div>
        <div className="flex items-center justify-between px-1.5 py-2">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            aria-label="LuvioIQ"
            className="flex items-center overflow-hidden"
          >
            {!sidebarCollapsed || mobile ? (
              <LuvioWordmark isDark className="h-6 w-auto" />
            ) : (
              <LuvioLogo className="h-5 w-auto" />
            )}
          </a>

          {!mobile ? (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="hidden rounded p-1.5 text-zinc-400 hover:bg-white/5 hover:text-white lg:inline-flex"
              aria-label="Toggle sidebar"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded p-1.5 text-zinc-400 hover:bg-white/5 hover:text-white"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {(!sidebarCollapsed || mobile) && (
          <div className="mt-3 px-1">
            <FloatingMenu
              matchWidth
              trigger={() => (
                <button
                  type="button"
                  className="flex w-full items-center justify-between rounded-md border border-[#27272A] bg-[#0A0A0B] px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
                >
                  <span className="truncate">{activeWorkspace.name}</span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                </button>
              )}
            >
              {({ close }) => (
                <div className="space-y-0.5">
                  {session.workspaces.map((ws) => (
                    <button
                      key={ws.id}
                      type="button"
                      onClick={() => {
                        setActiveWorkspaceId(ws.id);
                        void qc.invalidateQueries();
                        close();
                      }}
                      className={`flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs ${
                        ws.id === activeWorkspace.id
                          ? 'bg-zinc-800 text-white'
                          : 'text-zinc-300 hover:bg-zinc-800/60'
                      }`}
                    >
                      <span className="truncate">{ws.name}</span>
                      {ws.id === activeWorkspace.id && <Check className="h-3.5 w-3.5" />}
                    </button>
                  ))}
                </div>
              )}
            </FloatingMenu>
          </div>
        )}

        <nav className="mt-5 space-y-0.5">
          {APP_ROUTES.map((item) => {
            const Icon = item.icon;
            const active = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.path);
                  if (mobile) setMobileMenuOpen(false);
                }}
                title={sidebarCollapsed && !mobile ? item.label : undefined}
                className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs font-medium transition ${
                  active
                    ? 'bg-zinc-800/80 text-white'
                    : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {(!sidebarCollapsed || mobile) && (
                  <span className="truncate">{item.label}</span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#27272A] pt-3">
        <div className="flex items-center justify-between gap-2 px-2 py-1.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[#27272A] bg-[#0A0A0B] text-[10px] font-semibold text-zinc-200">
              {session.user.fullName.slice(0, 2).toUpperCase()}
            </div>
            {(!sidebarCollapsed || mobile) && (
              <div className="min-w-0">
                <div className="truncate text-xs font-medium text-zinc-200">
                  {session.user.fullName}
                </div>
                <div className="truncate text-[11px] text-zinc-500">{session.user.email}</div>
              </div>
            )}
          </div>
          {(!sidebarCollapsed || mobile) && (
            <button
              type="button"
              onClick={handleLogout}
              className="rounded p-1 text-zinc-500 hover:bg-white/5 hover:text-white"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <BrandThemeProvider>
      <div className="flex min-h-screen bg-[#0A0A0B] text-zinc-100">
        <aside
          className={`hidden shrink-0 border-r border-[#27272A] bg-[#0A0A0B] transition-all duration-150 lg:block ${
            sidebarCollapsed ? 'w-[64px]' : 'w-60'
          }`}
        >
          <div className="sticky top-0 h-screen">
            <SidebarContent />
          </div>
        </aside>

        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex bg-black/70 lg:hidden">
            <aside className="h-full w-60 border-r border-[#27272A] bg-[#0A0A0B]">
              <SidebarContent mobile />
            </aside>
            <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[#27272A] bg-[#0A0A0B] px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-md border border-[#27272A] p-1.5 text-zinc-300 hover:bg-white/5 lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs">
                <span className="truncate text-zinc-500">{activeWorkspace.name}</span>
                <span className="text-zinc-600">/</span>
                <span className="truncate font-medium text-zinc-100">{activeMeta.label}</span>
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {billingUsage?.trialExpired && (
                <button
                  type="button"
                  onClick={() => onNavigate('/app/billing')}
                  className="rounded-md border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/25"
                >
                  Trial Ended · Upgrade
                </button>
              )}
              {!billingUsage?.trialExpired && billingUsage?.trialActive && (
                <button
                  type="button"
                  onClick={() => onNavigate('/app/billing')}
                  className="hidden rounded-md border border-indigo-500/35 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-medium text-indigo-300 hover:bg-indigo-500/20 sm:inline-flex"
                >
                  3-Day Trial · {billingUsage.trialDaysRemaining ?? 3}d left
                </button>
              )}
              {activeRoute === 'brand_kit' && (
                <button
                  type="button"
                  onClick={() => setSaveSignal((n) => n + 1)}
                  className="rounded-md bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-950 transition hover:bg-white"
                >
                  {brandKitDirty ? 'Save Changes *' : 'Save Changes'}
                </button>
              )}
            </div>
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
            <Suspense fallback={<StudioSkeleton />}>
              {brandKit && activeRoute === 'overview' && (
                <WorkspaceOverview
                  workspace={activeWorkspace}
                  brandKit={brandKit}
                  onNavigate={onNavigate}
                  onOpenEmbed={openEmbed}
                />
              )}
              {brandKit && activeRoute === 'brand_kit' && (
                <BrandKitStudio brandKit={brandKit} saveSignal={saveSignal} />
              )}
              {brandKit && activeRoute === 'testimonial' && (
                <TestimonialsStudio
                  brandKit={brandKit}
                  workspaceSlug={workspaceSlug}
                  onOpenCollectPage={(slug) => onNavigate(`/collect/${encodeURIComponent(slug)}`)}
                  onOpenEmbed={(slug, layout) => openEmbed(slug, 'testimonial', layout)}
                />
              )}
              {brandKit && activeRoute === 'social_studio' && (
                <SocialStudio
                  brandKit={brandKit}
                  onOpenEmbed={(id) => openEmbed(id, 'carousel')}
                />
              )}
              {brandKit && activeRoute === 'product_tour' && (
                <ProductTourStudio
                  brandKit={brandKit}
                  onOpenEmbed={(slug) => openEmbed(slug, 'product_tour')}
                />
              )}
              {brandKit && activeRoute === '3d_ar' && (
                <ThreeDARStudio
                  brandKit={brandKit}
                  onOpenEmbed={(slug) => openEmbed(slug, '3d_ar')}
                />
              )}
              {brandKit && activeRoute === 'video_studio' && (
                <VideoStudio
                  brandKit={brandKit}
                  onOpenEmbed={(id) => openEmbed(id, 'faceless_reel')}
                />
              )}
              {brandKit && activeRoute === 'billing' && (
                <BillingPage brandKit={brandKit} />
              )}
            </Suspense>
          </main>
        </div>

        <EmbedCodeModal
          open={embedModal.open}
          onClose={() => setEmbedModal((s) => ({ ...s, open: false }))}
          studioType={embedModal.studioType}
          slug={embedModal.slug}
          layout={embedModal.layout}
          brandKit={brandKit}
        />
      </div>
    </BrandThemeProvider>
  );
}

function LuvioIQRouter() {
  const qc = useQueryClient();
  const { notify } = useToast();
  const [pathname, setPathname] = useState(() => window.location.pathname);

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (path: string) => {
    if (path !== window.location.pathname) {
      window.history.pushState({}, '', path);
      setPathname(path);
      window.scrollTo({ top: 0 });
    }
  };

  const inviteToken = matchInviteToken(pathname);
  const isProtected =
    pathname.startsWith('/app') || pathname.startsWith('/settings') || Boolean(inviteToken);
  const isAuthRoute =
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname === '/forgot-password' ||
    pathname === '/reset-password';

  const { data: session, isLoading: sessionLoading } = useQuery({
    queryKey: ['auth-session'],
    queryFn: api.getSession,
    staleTime: 120_000,
    enabled: isProtected || isAuthRoute,
  });

  // Strict route protection & tokenized team invite acceptance
  useEffect(() => {
    if (inviteToken) {
      try {
        sessionStorage.setItem('luvioiq_pending_invite', inviteToken);
      } catch {
        // ignore storage errors
      }
      if (!sessionLoading && !session) {
        navigate('/signup');
        return;
      }
      if (session) {
        void api
          .acceptWorkspaceInvite(inviteToken)
          .then((res) => {
            try {
              sessionStorage.removeItem('luvioiq_pending_invite');
            } catch {
              // ignore
            }
            useStudioStore.getState().setActiveWorkspaceId(res.workspace.id);
            void qc.invalidateQueries({ queryKey: ['auth-session'] });
            notify(`Joined workspace ${res.workspace.name}`);
            navigate('/app/brand-kit');
          })
          .catch(() => {
            navigate('/app/brand-kit');
          });
      }
      return;
    }

    if (isProtected && !sessionLoading && !session) {
      navigate('/login');
    } else if ((pathname === '/login' || pathname === '/signup') && session) {
      let target = '/app/overview';
      try {
        const pendingInvite = sessionStorage.getItem('luvioiq_pending_invite');
        if (pendingInvite) {
          sessionStorage.removeItem('luvioiq_pending_invite');
          void api.acceptWorkspaceInvite(pendingInvite).then((res) => {
            useStudioStore.getState().setActiveWorkspaceId(res.workspace.id);
            void qc.invalidateQueries({ queryKey: ['auth-session'] });
          });
        } else if (sessionStorage.getItem('luvioiq_pending_checkout')) {
          target = '/app/billing';
        }
      } catch {
        // ignore storage errors
      }
      navigate(target);
    } else if (pathname === '/app' || pathname === '/app/') {
      if (session) navigate('/app/overview');
    }
  }, [isProtected, inviteToken, pathname, session, sessionLoading]);

  const collectSlug = matchCollectSlug(pathname);
  if (collectSlug) {
    return (
      <Suspense fallback={<PageSkeleton />}>
        <CollectPage
          workspaceSlug={collectSlug}
          onNavigateHome={() => navigate(session ? '/app/testimonials' : '/')}
        />
      </Suspense>
    );
  }

  const public3DSlug = matchPublic3DSlug(pathname);
  if (public3DSlug) {
    return (
      <Suspense fallback={<PageSkeleton />}>
        <Public3DViewPage
          slug={public3DSlug}
          onNavigateHome={() => navigate(session ? '/app/3d' : '/')}
        />
      </Suspense>
    );
  }

  const publicTourSlug = matchPublicTourSlug(pathname);
  if (publicTourSlug) {
    return (
      <Suspense fallback={<PageSkeleton />}>
        <PublicTourViewPage
          slug={publicTourSlug}
          onNavigateHome={() => navigate(session ? '/app/tours' : '/')}
        />
      </Suspense>
    );
  }

  const publicVideoId = matchPublicVideoId(pathname);
  if (publicVideoId) {
    return (
      <Suspense fallback={<PageSkeleton />}>
        <PublicVideoViewPage
          id={publicVideoId}
          onNavigateHome={() => navigate(session ? '/app/video' : '/')}
        />
      </Suspense>
    );
  }

  if (
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname === '/forgot-password' ||
    pathname === '/reset-password'
  ) {
    const mode =
      pathname === '/signup'
        ? 'signup'
        : pathname === '/forgot-password'
          ? 'forgot-password'
          : pathname === '/reset-password'
            ? 'reset-password'
            : 'login';
    return (
      <Suspense fallback={<PageSkeleton />}>
        <AuthPage
          mode={mode}
          onNavigate={navigate}
          onAuthenticated={(auth) => {
            qc.setQueryData(['auth-session'], auth);
            let target = '/app/overview';
            try {
              if (sessionStorage.getItem('luvioiq_pending_checkout')) {
                target = '/app/billing';
              }
            } catch {
              // ignore storage errors
            }
            navigate(target);
          }}
        />
      </Suspense>
    );
  }

  if (isProtected) {
    if (sessionLoading || !session) {
      return <PageSkeleton />;
    }
    if (!matchAppRoute(pathname)) {
      return (
        <Suspense fallback={<PageSkeleton />}>
          <NotFoundPage onNavigate={navigate} />
        </Suspense>
      );
    }
    return (
      <ProtectedWorkspaceApp
        pathname={pathname}
        onNavigate={navigate}
        session={session}
      />
    );
  }

  const featureSlug = matchFeatureSlug(pathname);
  const validFeatures = new Set([
    'testimonials',
    'social',
    'tours',
    '3d',
    'video',
    'brand-kit',
    'embeds',
  ]);
  if (featureSlug && validFeatures.has(featureSlug)) {
    return (
      <Suspense fallback={<PageSkeleton />}>
        <FeatureDetailPage slug={featureSlug} onNavigate={navigate} />
      </Suspense>
    );
  }

  const solutionSlug = matchSolutionSlug(pathname);
  const validSolutions = new Set(['saas', 'ecommerce', 'agencies', 'customer-marketing']);
  if (solutionSlug && validSolutions.has(solutionSlug)) {
    return (
      <Suspense fallback={<PageSkeleton />}>
        <SolutionsPage slug={solutionSlug} onNavigate={navigate} />
      </Suspense>
    );
  }

  if (pathname === '/pricing' || pathname === '/pricing/') {
    return (
      <Suspense fallback={<PageSkeleton />}>
        <PricingPage onNavigate={navigate} />
      </Suspense>
    );
  }

  if (pathname === '/' || pathname === '') {
    return (
      <Suspense fallback={<PageSkeleton />}>
        <LandingPage onNavigate={navigate} />
      </Suspense>
    );
  }

  return (
    <Suspense fallback={<PageSkeleton />}>
      <NotFoundPage onNavigate={navigate} />
    </Suspense>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <SitePreferencesProvider>
        <ToastProvider>
          <LuvioIQRouter />
        </ToastProvider>
      </SitePreferencesProvider>
    </ErrorBoundary>
  );
}

export default App;
