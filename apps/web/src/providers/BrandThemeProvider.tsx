import { useEffect, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, setActiveWorkspaceHeader } from '../api/client';
import { useStudioStore } from '../store/studioStore';
import type { BrandKit } from '../types/showcraft';

export const BRAND_KIT_QUERY_KEY = (workspaceId: string) =>
  ['brand-kit', workspaceId] as const;

const GOOGLE_FONT_PRESETS = new Set([
  'Plus Jakarta Sans',
  'Space Grotesk',
  'Playfair Display',
  'Inter',
]);

export function loadGoogleFonts(fonts: string[]) {
  const unique = Array.from(
    new Set(
      fonts
        .map((f) => f.trim())
        .filter((f) => f.length > 0 && (GOOGLE_FONT_PRESETS.has(f) || /^[A-Za-z0-9 ]+$/.test(f))),
    ),
  );
  if (unique.length === 0) return;

  const families = unique
    .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, '+')}:wght@400;500;600;700;800`)
    .join('&');
  const href = `https://fonts.googleapis.com/css2?${families}&display=swap`;

  let link = document.getElementById('luvioiq-dynamic-fonts') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.id = 'luvioiq-dynamic-fonts';
    link.rel = 'stylesheet';
    document.head.appendChild(link);
  }
  if (link.href !== href) {
    link.href = href;
  }
}

export function applyBrandKitCssVars(kit: BrandKit) {
  const root = document.documentElement;
  root.style.setProperty('--brand-primary', kit.primaryColor || '#6366F1');
  root.style.setProperty('--brand-secondary', kit.secondaryColor || '#10B981');
  root.style.setProperty('--brand-bg', kit.bgColor || '#09090B');
  root.style.setProperty('--brand-text', kit.textColor || '#FAFAFA');
  root.style.setProperty(
    '--brand-font-heading',
    `"${kit.headingFont || 'Plus Jakarta Sans'}", system-ui, sans-serif`,
  );
  root.style.setProperty(
    '--brand-font-body',
    `"${kit.bodyFont || 'Inter'}", system-ui, sans-serif`,
  );

  loadGoogleFonts([kit.headingFont, kit.bodyFont]);
}

export function useBrandKit() {
  const activeWorkspaceId = useStudioStore((s) => s.activeWorkspaceId);

  const query = useQuery({
    queryKey: BRAND_KIT_QUERY_KEY(activeWorkspaceId || 'default'),
    queryFn: () => api.getBrandKit(activeWorkspaceId || undefined),
    staleTime: 60_000,
  });

  useEffect(() => {
    if (query.data) {
      applyBrandKitCssVars(query.data);
    }
  }, [query.data]);

  return query;
}

export function useSaveBrandKit() {
  const qc = useQueryClient();
  const activeWorkspaceId = useStudioStore((s) => s.activeWorkspaceId);

  return useMutation({
    mutationFn: (kit: BrandKit) => api.saveBrandKit(kit),
    onMutate: async (nextKit) => {
      const key = BRAND_KIT_QUERY_KEY(activeWorkspaceId || 'default');
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<BrandKit>(key);
      qc.setQueryData(key, nextKit);
      applyBrandKitCssVars(nextKit);
      return { prev, key };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) {
        qc.setQueryData(ctx.key, ctx.prev);
        applyBrandKitCssVars(ctx.prev);
      }
    },
    onSuccess: (saved) => {
      const key = BRAND_KIT_QUERY_KEY(activeWorkspaceId || 'default');
      qc.setQueryData(key, saved);
      applyBrandKitCssVars(saved);
    },
  });
}

export function useScrapeBrandKit() {
  const qc = useQueryClient();
  const activeWorkspaceId = useStudioStore((s) => s.activeWorkspaceId);

  return useMutation({
    mutationFn: api.scrapeBrandKit,
    onSuccess: (scraped) => {
      const key = BRAND_KIT_QUERY_KEY(activeWorkspaceId || 'default');
      qc.setQueryData(key, scraped);
      applyBrandKitCssVars(scraped);
    },
  });
}

export function BrandThemeProvider({ children }: { children: ReactNode }) {
  const activeWorkspaceId = useStudioStore((s) => s.activeWorkspaceId);
  const setTestimonialLayout = useStudioStore((s) => s.setTestimonialLayout);

  // Set active workspace header synchronously before child queries dispatch
  setActiveWorkspaceHeader(activeWorkspaceId);

  const { data: brandKit } = useBrandKit();

  useEffect(() => {
    if (brandKit?.defaultTestimonialLayout) {
      setTestimonialLayout(brandKit.defaultTestimonialLayout);
    }
  }, [brandKit?.workspaceId, brandKit?.defaultTestimonialLayout, setTestimonialLayout]);

  return <>{children}</>;
}
