import type {
  AnalyticsSummary,
  AuthResponse,
  BillingUsage,
  BrandKit,
  CheckoutResponse,
  FetchedReviewMetadata,
  GenerateScriptResponse,
  PlanTier,
  PresignResponse,
  ProductTour,
  Showcase3D,
  SocialAspectRatio,
  SocialDeck,
  SocialSlide,
  StudioId,
  Testimonial,
  TestimonialLayoutVariant,
  VideoProject,
  Workspace,
  WorkspaceMember,
  WorkspaceOverviewData,
} from '../types/showcraft';

const API_BASE = import.meta.env.VITE_API_URL ?? '';

let activeWorkspaceHeader = '';
export function setActiveWorkspaceHeader(workspaceId: string) {
  activeWorkspaceHeader = workspaceId;
}

export class ApiError extends Error {
  status: number;
  limit?: number;
  requiredPlan?: string;

  constructor(status: number, message: string, limit?: number, requiredPlan?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.limit = limit;
    this.requiredPlan = requiredPlan;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (activeWorkspaceHeader) {
    headers['X-Workspace-Id'] = activeWorkspaceHeader;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: 'include',
    headers,
  });
  if (!res.ok) {
    const errText = await res.text();
    let msg = errText || `HTTP ${res.status}`;
    let limit: number | undefined;
    let requiredPlan: string | undefined;
    try {
      const parsed = JSON.parse(errText) as {
        error?: string;
        limit?: number;
        requiredPlan?: string;
      };
      if (parsed.error) msg = parsed.error;
      limit = parsed.limit;
      requiredPlan = parsed.requiredPlan;
    } catch {
      // plain text error
    }
    throw new ApiError(res.status, msg, limit, requiredPlan);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

export const api = {
  async getSession(): Promise<AuthResponse | null> {
    try {
      return await request<AuthResponse>('/api/v1/workspaces/me');
    } catch {
      return null;
    }
  },

  async createWorkspace(name: string): Promise<Workspace> {
    return await request<Workspace>('/api/v1/workspaces', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  },

  async updateCurrentWorkspace(payload: {
    name?: string;
    customDomain?: string;
  }): Promise<Workspace> {
    return await request<Workspace>('/api/v1/workspaces/current', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async listWorkspaceMembers(): Promise<WorkspaceMember[]> {
    const res = await request<{ items: WorkspaceMember[] }>('/api/v1/workspaces/members');
    return res.items ?? [];
  },

  async inviteWorkspaceMember(
    email: string,
    role: 'owner' | 'editor' = 'editor',
  ): Promise<WorkspaceMember> {
    return await request<WorkspaceMember>('/api/v1/workspaces/members', {
      method: 'POST',
      body: JSON.stringify({ email, role }),
    });
  },

  async acceptWorkspaceInvite(token: string): Promise<{ accepted: boolean; workspace: Workspace }> {
    return await request<{ accepted: boolean; workspace: Workspace }>(
      '/api/v1/workspaces/invites/accept',
      {
        method: 'POST',
        body: JSON.stringify({ token }),
      },
    );
  },

  async verifyCustomDomain(): Promise<{
    domain: string;
    domainVerified: boolean;
    expectedTarget: string;
    cnameDetected?: string;
  }> {
    return await request('/api/v1/workspaces/custom-domain/verify', {
      method: 'POST',
    });
  },

  async removeWorkspaceMember(memberId: string): Promise<void> {
    await request<void>(`/api/v1/workspaces/members/${encodeURIComponent(memberId)}`, {
      method: 'DELETE',
    });
  },

  async logout(): Promise<void> {
    await request('/api/v1/auth/logout', { method: 'POST' }).catch(() => undefined);
  },

  async forgotPassword(
    email: string,
  ): Promise<{ sent: boolean; message: string; devResetToken?: string }> {
    return await request<{ sent: boolean; message: string; devResetToken?: string }>(
      '/api/v1/auth/forgot-password',
      {
        method: 'POST',
        body: JSON.stringify({ email }),
      },
    );
  },

  async resetPassword(token: string, newPassword: string): Promise<{ reset: boolean }> {
    return await request<{ reset: boolean }>('/api/v1/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
    });
  },

  async listSocialDecks(): Promise<SocialDeck[]> {
    const res = await request<{ items: SocialDeck[] }>('/api/v1/social');
    return res.items ?? [];
  },

  async saveSocialDeck(payload: {
    id?: string;
    title: string;
    aspectRatio: SocialAspectRatio;
    slides: SocialSlide[];
  }): Promise<SocialDeck> {
    return await request<SocialDeck>('/api/v1/social', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async deleteSocialDeck(id: string): Promise<void> {
    await request<void>(`/api/v1/social/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    return await request<AuthResponse>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  async register(payload: {
    email: string;
    password: string;
    fullName: string;
    workspaceName: string;
  }): Promise<AuthResponse> {
    return await request<AuthResponse>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getBrandKit(workspaceId?: string): Promise<BrandKit> {
    return await request<BrandKit>('/api/v1/brand-kit', {
      headers: workspaceId ? { 'X-Workspace-Id': workspaceId } : undefined,
    });
  },

  async saveBrandKit(
    kit: Partial<BrandKit> & { defaultTestimonialLayout?: TestimonialLayoutVariant },
  ): Promise<BrandKit> {
    return await request<BrandKit>('/api/v1/brand-kit', {
      method: 'PUT',
      body: JSON.stringify(kit),
    });
  },

  async scrapeBrandKit(url: string): Promise<BrandKit> {
    return await request<BrandKit>('/api/v1/brand-kit/scrape', {
      method: 'POST',
      body: JSON.stringify({ url }),
    });
  },

  async presignUpload(
    fileName: string,
    contentType: string,
    studioType: StudioId,
  ): Promise<PresignResponse> {
    return await request<PresignResponse>('/api/v1/storage/presign', {
      method: 'POST',
      body: JSON.stringify({ fileName, contentType, studioType }),
    });
  },

  async uploadFile(
    file: File | Blob,
    studioType: StudioId,
    fileName?: string,
  ): Promise<{ objectKey: string; publicUrl: string }> {
    const name = fileName || (file instanceof File ? file.name : `upload-${Date.now()}.bin`);
    const contentType = file.type || 'application/octet-stream';
    const presign = await api.presignUpload(name, contentType, studioType);
    if (!presign.uploadUrl) {
      throw new ApiError(500, 'Upload target unavailable');
    }

    const isLocal = presign.mode === 'local' || presign.uploadUrl.startsWith('/api/');
    const targetUrl = isLocal ? `${API_BASE}${presign.uploadUrl}` : presign.uploadUrl;
    const headers: Record<string, string> = { 'Content-Type': contentType };
    if (isLocal && activeWorkspaceHeader) {
      headers['X-Workspace-Id'] = activeWorkspaceHeader;
    }

    const putRes = await fetch(targetUrl, {
      method: 'PUT',
      headers,
      credentials: isLocal ? 'include' : 'omit',
      body: file,
    });
    if (!putRes.ok) {
      throw new ApiError(putRes.status, `File upload failed (HTTP ${putRes.status})`);
    }
    return { objectKey: presign.objectKey, publicUrl: presign.publicUrl };
  },

  async uploadPublicTestimonialMedia(
    workspaceSlug: string,
    file: File | Blob,
    fileName = `testimonial-${Date.now()}.webm`,
  ): Promise<{ objectKey: string; publicUrl: string }> {
    const contentType = file.type || 'video/webm';
    const presign = await request<PresignResponse>(
      `/api/v1/public/storage/presign/${encodeURIComponent(workspaceSlug)}`,
      {
        method: 'POST',
        body: JSON.stringify({ fileName, contentType, studioType: 'testimonial' }),
      },
    );
    if (!presign.uploadUrl) {
      throw new ApiError(500, 'Public upload target unavailable');
    }
    const isLocal = presign.mode === 'local' || presign.uploadUrl.startsWith('/api/');
    const targetUrl = isLocal ? `${API_BASE}${presign.uploadUrl}` : presign.uploadUrl;
    const putRes = await fetch(targetUrl, {
      method: 'PUT',
      headers: { 'Content-Type': contentType },
      body: file,
    });
    if (!putRes.ok) {
      throw new ApiError(putRes.status, `Media upload failed (HTTP ${putRes.status})`);
    }
    return { objectKey: presign.objectKey, publicUrl: presign.publicUrl };
  },

  async listTestimonials(status?: 'pending' | 'approved'): Promise<Testimonial[]> {
    const q = status ? `?status=${status}` : '';
    const res = await request<{ items: Testimonial[] }>(`/api/v1/testimonials${q}`);
    return res.items ?? [];
  },

  async updateTestimonialStatus(
    id: string,
    status: 'pending' | 'approved',
  ): Promise<Testimonial> {
    return await request<Testimonial>(`/api/v1/testimonials/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  async updateTestimonial(
    id: string,
    payload: {
      authorName: string;
      authorRole: string;
      authorCompany: string;
      rating: number;
      content: string;
    },
  ): Promise<Testimonial> {
    return await request<Testimonial>(`/api/v1/testimonials/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async fetchTestimonialFromUrl(url: string): Promise<FetchedReviewMetadata> {
    return await request<FetchedReviewMetadata>('/api/v1/testimonials/fetch-url', {
      method: 'POST',
      body: JSON.stringify({ url }),
    });
  },

  async deleteTestimonial(id: string): Promise<void> {
    await request<void>(`/api/v1/testimonials/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async bulkImportTestimonials(
    items: Array<{
      authorName: string;
      authorRole: string;
      authorCompany: string;
      rating: number;
      content: string;
      status?: 'pending' | 'approved';
    }>,
  ): Promise<{ items: Testimonial[]; count: number }> {
    return await request<{ items: Testimonial[]; count: number }>(
      '/api/v1/testimonials/bulk',
      {
        method: 'POST',
        body: JSON.stringify({ items }),
      },
    );
  },

  async getPublicWorkspace(
    workspaceSlug: string,
  ): Promise<{ workspace: Workspace; brandKit: BrandKit }> {
    return await request<{ workspace: Workspace; brandKit: BrandKit }>(
      `/api/v1/public/workspaces/${encodeURIComponent(workspaceSlug)}`,
    );
  },

  async submitPublicTestimonial(
    workspaceSlug: string,
    payload: {
      authorName: string;
      authorRole: string;
      authorCompany: string;
      rating: number;
      content: string;
      videoR2Key?: string;
    },
  ): Promise<Testimonial> {
    return await request<Testimonial>(
      `/api/v1/public/testimonials/${encodeURIComponent(workspaceSlug)}`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  async listTours(): Promise<ProductTour[]> {
    const res = await request<{ items: ProductTour[] }>('/api/v1/tours');
    return res.items ?? [];
  },

  async createTour(payload: Partial<ProductTour>): Promise<ProductTour> {
    return await request<ProductTour>('/api/v1/tours', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateTour(id: string, payload: Partial<ProductTour>): Promise<ProductTour> {
    return await request<ProductTour>(`/api/v1/tours/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async deleteTour(id: string): Promise<void> {
    await request<void>(`/api/v1/tours/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async listShowcases3D(): Promise<Showcase3D[]> {
    const res = await request<{ items: Showcase3D[] }>('/api/v1/3d');
    return res.items ?? [];
  },

  async createShowcase3D(payload: Partial<Showcase3D>): Promise<Showcase3D> {
    return await request<Showcase3D>('/api/v1/3d', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateShowcase3D(id: string, payload: Partial<Showcase3D>): Promise<Showcase3D> {
    return await request<Showcase3D>(`/api/v1/3d/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async deleteShowcase3D(id: string): Promise<void> {
    await request<void>(`/api/v1/3d/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async getPublicShowcase3D(slug: string): Promise<{ showcase3d: Showcase3D; brandKit: BrandKit }> {
    return await request<{ showcase3d: Showcase3D; brandKit: BrandKit }>(
      `/api/v1/public/3d/${encodeURIComponent(slug)}`,
    );
  },

  async getBillingUsage(): Promise<BillingUsage> {
    return await request<BillingUsage>('/api/v1/billing/usage');
  },

  async trackMonthlyExport(
    eventType: 'carousel' | 'gif' | 'video',
  ): Promise<{ eventType: string; count: number; limit: number }> {
    return await request<{ eventType: string; count: number; limit: number }>(
      '/api/v1/billing/track-export',
      {
        method: 'POST',
        body: JSON.stringify({ eventType }),
      },
    );
  },

  async createCheckout(
    plan: PlanTier,
    currency: 'USD' = 'USD',
    billingCycle: 'monthly' | 'annual' = 'monthly',
  ): Promise<CheckoutResponse> {
    return await request<CheckoutResponse>('/api/v1/billing/checkout', {
      method: 'POST',
      body: JSON.stringify({ plan, currency, billingCycle }),
    });
  },

  async cancelSubscription(): Promise<{ canceled: boolean; planTier: PlanTier }> {
    return await request<{ canceled: boolean; planTier: PlanTier }>('/api/v1/billing/cancel', {
      method: 'POST',
    });
  },

  async getAnalyticsSummary(): Promise<AnalyticsSummary> {
    return await request<AnalyticsSummary>('/api/v1/analytics/summary');
  },

  async getWorkspaceOverview(): Promise<WorkspaceOverviewData> {
    return await request<WorkspaceOverviewData>('/api/v1/overview');
  },

  async getPublicTour(slug: string): Promise<{ tour: ProductTour; brandKit: BrandKit }> {
    return await request<{ tour: ProductTour; brandKit: BrandKit }>(
      `/api/v1/public/tours/${encodeURIComponent(slug)}`,
    );
  },

  async getPublicVideoProject(id: string): Promise<{ video: VideoProject; brandKit: BrandKit }> {
    return await request<{ video: VideoProject; brandKit: BrandKit }>(
      `/api/v1/public/videos/${encodeURIComponent(id)}`,
    );
  },

  trackPublicEvent(widgetType: string, targetSlug: string, eventName: string): void {
    void fetch(`${API_BASE}/api/v1/public/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({ widgetType, targetSlug, eventName }),
    }).catch(() => undefined);
  },

  async listVideoProjects(): Promise<VideoProject[]> {
    const res = await request<{ items: VideoProject[] }>('/api/v1/videos');
    return res.items ?? [];
  },

  async createVideoProject(payload: Partial<VideoProject>): Promise<VideoProject> {
    return await request<VideoProject>('/api/v1/videos', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateVideoProject(id: string, payload: Partial<VideoProject>): Promise<VideoProject> {
    return await request<VideoProject>(`/api/v1/videos/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async deleteVideoProject(id: string): Promise<void> {
    await request<void>(`/api/v1/videos/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async generateVideoScript(topic: string): Promise<GenerateScriptResponse> {
    return await request<GenerateScriptResponse>('/api/v1/videos/generate-script', {
      method: 'POST',
      body: JSON.stringify({ topic }),
    });
  },
};
