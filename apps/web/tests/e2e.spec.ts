import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

test.describe('LuvioIQ Public Site & Interactive Studios E2E', () => {
  test('landing page dropdowns have zero layout shift, light/dark toggle works, and 15 languages translate full page', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    const heroHeading = page.locator('h1');
    await expect(heroHeading).toBeVisible();

    // Verify absolute dropdowns do NOT push hero heading down
    const beforeBox = await heroHeading.boundingBox();
    expect(beforeBox).not.toBeNull();

    await page.getByRole('button', { name: 'Features' }).click();
    await expect(page.locator('header').getByText('Brand Kit Manager')).toBeVisible();
    const afterFeaturesBox = await heroHeading.boundingBox();
    expect(Math.abs((afterFeaturesBox?.y ?? 0) - (beforeBox?.y ?? 0))).toBeLessThan(2);

    await page.getByRole('button', { name: 'Solutions' }).click();
    await expect(page.locator('header').getByText('B2B Software Teams')).toBeVisible();
    const afterSolutionsBox = await heroHeading.boundingBox();
    expect(Math.abs((afterSolutionsBox?.y ?? 0) - (beforeBox?.y ?? 0))).toBeLessThan(2);
    await page.keyboard.press('Escape');

    // Light / Dark theme toggle
    await expect(page.locator('html')).toHaveAttribute('data-site-theme', 'dark');
    await page.getByRole('button', { name: /Switch to Light Mode/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-site-theme', 'light');
    await page.getByRole('button', { name: /Switch to Dark Mode/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-site-theme', 'dark');

    // Top 15 Languages picker (with circular SVG country flags + RTL for Arabic)
    await page.getByRole('button', { name: 'Select page language' }).click();
    await expect(page.getByText(/Global Languages \(15\)/i)).toBeVisible();
    await page.getByRole('button', { name: 'हिन्दी' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
    await expect(page.getByText('हर टचपॉइंट के लिए एकीकृत क्रिएशन')).toBeVisible();
    await expect(page.getByText('रिस्पॉन्सिव ग्रिड और FOMO एम्बेड')).toBeVisible();

    await page.getByRole('button', { name: 'Select page language' }).click();
    await page.getByRole('button', { name: 'العربية' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

    // Switch back to English and verify mobile navbar displays translator trigger directly
    await page.getByRole('button', { name: 'Select page language' }).click();
    await page.getByRole('button', { name: 'English' }).click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.getByRole('button', { name: 'Select page language' })).toContainText('EN');

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole('button', { name: 'Select page language' })).toBeVisible();
    const bannerBox = await page.locator('#suite-banner').boundingBox();
    expect(bannerBox?.height ?? 99).toBeLessThan(44);
    await page.getByRole('button', { name: 'Toggle menu' }).click();
    await expect(page.getByText('Creative Studios')).toHaveCount(0);
    await page.getByRole('button', { name: 'Features' }).last().click();
    await expect(page.getByText('Creative Studios')).toBeVisible();
    await page.getByRole('button', { name: 'Toggle menu' }).click();
    await page.setViewportSize({ width: 1280, height: 720 });

    await page.getByRole('button', { name: '3D & AR', exact: true }).first().click();
    await expect(page.getByText('app.luvioiq.com/3d')).toBeVisible();
    await expect(page.locator('model-viewer').first()).toBeVisible({ timeout: 10000 });
    expect((await page.request.get('/models/studio-headphones.glb')).status()).toBe(200);

    // Verify dual-track marquee actively animates horizontally and integration hub works
    const marqueeTrack = page.locator('.marquee-track').first();
    await expect(marqueeTrack).toBeVisible();
    const marqueeAnim = await marqueeTrack.evaluate((el) => {
      const style = window.getComputedStyle(el);
      return { name: style.animationName, state: style.animationPlayState };
    });
    expect(marqueeAnim.name).toContain('luvioiq-marquee-left');
    expect(marqueeAnim.state).toBe('running');

    await page.getByRole('button', { name: 'E-Commerce' }).click();
    await expect(page.getByText('Shopify Online Store 2.0 Setup')).toBeVisible();
    await expect(page.locator('code', { hasText: 'data-target="shopify"' })).toBeVisible();
    await page.getByRole('button', { name: 'Site Builders' }).click();
    await expect(page.getByText('Webflow Designer Setup')).toBeVisible();
    await expect(page.locator('code', { hasText: 'data-target="webflow"' })).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('feature, solutions, and pricing pages render live interactive demos cleanly', async ({
    page,
  }) => {
    await page.goto('/features/tours');
    await expect(page).toHaveTitle(/Interactive Product Tours & Walkthroughs \| LuvioIQ/i);
    await expect(page.getByRole('heading', { name: /Interactive Product Tours/i })).toBeVisible();
    await page.getByRole('button', { name: 'Jump to tour step 2' }).click();
    await expect(page.getByText('One-Click Privacy Redaction')).toBeVisible();

    await page.getByRole('button', { name: 'Highlights' }).click();
    await expect(page.getByText('/features/tours')).toBeVisible();

    await page.goto('/solutions/ecommerce');
    await expect(
      page.getByRole('heading', { name: /Replace flat product photos/i }),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.locator('model-viewer').first()).toBeVisible({ timeout: 10000 });

    await page.goto('/pricing');
    await expect(page.getByText('$19', { exact: true })).toBeVisible();
    await expect(page.getByText('$29', { exact: true })).toBeVisible();
    await expect(page.getByText('$45', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Monthly', exact: true }).click();
    await expect(page.getByText('$25', { exact: true })).toBeVisible();
    await expect(page.getByText('$39', { exact: true })).toBeVisible();
    await expect(page.getByText('$69', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Differences Only' }).click();
    await expect(page.getByText('Remove LuvioIQ Branding (White-Label Embeds)')).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: 'Ultimate $69/mo' }).click();
    await expect(page.getByText('Unlimited HD MP4').first()).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 720 });

    // Verify technical SEO assets and structured data
    const robotsRes = await page.request.get('/robots.txt');
    expect(robotsRes.status()).toBe(200);
    expect(await robotsRes.text()).toContain('Sitemap: https://luvioiq.com/sitemap.xml');

    const sitemapRes = await page.request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    expect(await sitemapRes.text()).toContain('https://luvioiq.com/features/tours');

    expect((await page.request.get('/favicon.png')).status()).toBe(200);
    expect((await page.request.get('/luvio-logo-dark.webp')).status()).toBe(200);
    expect((await page.request.get('/luvio-logo-light.webp')).status()).toBe(200);
    expect((await page.request.get('/luvio-mark.webp')).status()).toBe(200);
    expect((await page.request.get('/og-image.png')).status()).toBe(200);

    await page.goto('/');
    const ldJson = await page.locator('script[type="application/ld+json"]').textContent();
    expect(ldJson).toContain('SoftwareApplication');
  });

  test('auth protection redirects to /login and full signup + studio workflows operate cleanly', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    // Protected route guard
    await page.goto('/app/brand-kit');
    await expect(page).toHaveURL(/\/login/);

    // Sign up via live Go API
    const uniqueEmail = `e2e-${Date.now()}@luvioiq.test`;
    await page.goto('/signup');
    await page.getByPlaceholder('Jordan Lee').fill('QA Engineer');
    await page.getByPlaceholder('Acme Inc.').fill('QA Corp');
    await page.getByPlaceholder('you@company.com').fill(uniqueEmail);
    await page.getByPlaceholder('Minimum 6 characters').fill('StrongPass123!');
    await page.getByRole('button', { name: 'Create Workspace' }).click();

    await expect(page).toHaveURL(/\/app\/overview/);
    await expect(page.getByText(/Workspace Command Center/i)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Testimonials', exact: true })).toBeVisible();
    await expect(page.getByText(/3-Day Trial/i).first()).toBeVisible();

    // Testimonials studio: Add Review, Social/G2 import modal, CSV modal & FOMO Toast layout + Embed code
    await page.getByRole('button', { name: 'Testimonials', exact: true }).click();
    await expect(page.getByRole('button', { name: /Add Review/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Import Social \/ G2/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Import CSV/i })).toBeVisible();
    await page.getByRole('button', { name: /Layout:/i }).click();
    await page.getByRole('button', { name: 'FOMO Toast' }).click();
    await page.getByRole('button', { name: 'Embed Widget' }).click();
    await expect(page.locator('pre', { hasText: 'data-layout="fomo"' })).toBeVisible();
    await page.getByRole('button', { name: 'Webflow' }).click();
    await expect(page.getByText('Webflow Designer Setup')).toBeVisible();
    await expect(page.locator('pre', { hasText: 'data-target="webflow"' })).toBeVisible();
    await page.getByRole('button', { name: 'Close modal' }).click();

    // Product Tours studio: Capture Screen, Blur tool & Export GIF button
    await page.getByRole('button', { name: 'Product Tours' }).click();
    await expect(page.getByRole('button', { name: /Capture Screen/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Blur Sensitive Data/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Export GIF/i })).toBeVisible();

    // 3D & AR studio + Public AR page
    await page.getByRole('button', { name: '3D & AR' }).click();
    await expect(page.getByText('Color Variants')).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: /Scan for AR/i }).click();
    await expect(page.getByText('Scan to View in AR')).toBeVisible();

    await page.goto('/view/3d/studio-headphones?ar=1');
    await expect(page.getByRole('button', { name: /View in AR/i })).toBeVisible({ timeout: 15000 });

    await page.goto('/view/tour/analytics-product-tour');
    await expect(page.getByText(/Interactive Demo/i)).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('button', { name: 'Prev' })).toBeVisible();

    // Social studio: Batch CSV generator modal + Billing Analytics view
    await page.goto('/app/social');
    await page.getByRole('button', { name: /Batch Generate/i }).click();
    await expect(page.getByText('Batch Generate Creatives')).toBeVisible();
    await expect(page.getByText(/3 rows detected/i)).toBeVisible();
    await page.keyboard.press('Escape');

    await page.goto('/app/billing');
    await expect(page.getByText('Embedded Widget Analytics')).toBeVisible();
    await expect(page.getByText('3-Day Free Trial · 3 day(s) remaining')).toBeVisible();
  });

  test('live embed bundle (luvioiq-embed.js) isolates Shadow DOM styles and enforces plan badges', async ({
    page,
    request,
  }) => {
    const embedBundlePath = path.resolve(
      process.cwd(),
      '../embed/dist/luvioiq-embed.js',
    );
    const embedScriptContent = fs.readFileSync(embedBundlePath, 'utf8');

    // Create a fresh Free-plan workspace via live API so test works against both memory and Postgres stores
    const regRes = await request.post('http://localhost:18080/api/v1/auth/register', {
      data: {
        email: `embed-${Date.now()}@luvioiq.test`,
        password: 'EmbedPass123!',
        fullName: 'Embed QA',
        workspaceName: 'Free Embed Test Co',
      },
    });
    expect(regRes.ok()).toBeTruthy();
    const regData = await regRes.json();
    const freeSlug: string = regData.workspace.slug;

    const bulkRes = await request.post('http://localhost:18080/api/v1/testimonials/bulk', {
      data: {
        items: [
          {
            authorName: 'Maya Patel',
            authorRole: 'Growth Lead',
            authorCompany: 'Orbit Retail',
            rating: 5,
            content: 'Zero styling breaks when pasted onto our live storefront.',
          },
        ],
      },
    });
    expect(bulkRes.ok()).toBeTruthy();

    const tourRes = await request.post('http://localhost:18080/api/v1/tours', {
      data: {
        title: 'Live Checkout Tour',
        frame_style: 'browser',
        steps: [
          {
            id: 's1',
            image_r2_key: '',
            x_percent: 30,
            y_percent: 40,
            zoom_scale: 1.2,
            title: 'Step One Welcome',
            description: 'First interactive tour highlight.',
            cta_text: 'Continue',
            cta_url: '',
            blur_regions: [{ id: 'b1', x_percent: 10, y_percent: 10, width_percent: 20, height_percent: 10 }],
          },
          {
            id: 's2',
            image_r2_key: '',
            x_percent: 70,
            y_percent: 60,
            zoom_scale: 1.3,
            title: 'Step Two Summary',
            description: 'Second interactive tour step.',
            cta_text: 'Finish',
            cta_url: '',
            blur_regions: [],
          },
        ],
      },
    });
    expect(tourRes.ok()).toBeTruthy();
    const tourData = await tourRes.json();

    const d3Res = await request.post('http://localhost:18080/api/v1/3d', {
      data: {
        title: 'Acoustic Monitor 3D',
        variant: 'split_ecommerce',
        price_label: '$349',
        buy_now_url: 'https://example.com/buy',
        color_swatches: [
          { name: 'Cobalt', hex: '#2563EB' },
          { name: 'Charcoal', hex: '#18181B' },
        ],
        hotspots: [
          { position: '0m 1m 0m', normal: '0m 1m 0m', label: 'Tweeter', detail: 'Titanium dome driver' },
        ],
      },
    });
    expect(d3Res.ok()).toBeTruthy();
    const d3Data = await d3Res.json();

    // Ensure Pro workspace (luvioiq-hq) also has at least one approved testimonial
    const demoLogin = await request.post('http://localhost:18080/api/v1/auth/login', {
      data: { email: 'demo@luvioiq.com', password: 'luvioiq-demo' },
    });
    expect(demoLogin.ok()).toBeTruthy();
    await request.post('http://localhost:18080/api/v1/testimonials/bulk', {
      data: {
        items: [
          {
            authorName: 'Jordan Lee',
            authorRole: 'VP Marketing',
            authorCompany: 'Northstar',
            rating: 5,
            content: 'White-label Pro embed displays with zero LuvioIQ badge.',
          },
        ],
      },
    });

    await page.route('http://localhost:15179/__embed-host.html', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: `<!doctype html>
          <html>
            <head>
              <style>
                h3 { font-size: 96px !important; color: rgb(255, 0, 0) !important; }
                button { border-radius: 99px !important; }
              </style>
            </head>
            <body>
              <div id="free-testimonials">
                <script src="http://localhost:15179/luvioiq-embed.js" data-type="testimonials" data-id="${freeSlug}"></script>
              </div>
              <div id="pro-fomo">
                <script src="http://localhost:15179/luvioiq-embed.js" data-type="testimonials" data-id="luvioiq-hq" data-layout="fomo"></script>
              </div>
              <div id="tour-embed">
                <script src="http://localhost:15179/luvioiq-embed.js" data-type="tour" data-id="${tourData.slug}"></script>
              </div>
              <div id="threed-embed">
                <script src="http://localhost:15179/luvioiq-embed.js" data-type="3d" data-id="${d3Data.slug}"></script>
              </div>
            </body>
          </html>`,
      });
    });

    await page.route('http://localhost:15179/luvioiq-embed.js', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/javascript',
        body: embedScriptContent,
      });
    });

    await page.goto('http://localhost:15179/__embed-host.html');

    // 1. Free testimonials widget: renders inside Shadow DOM, shows badge, blocks host 96px red H3 CSS
    const freeEmbed = page.locator('#free-testimonials luvioiq-embed');
    await expect(freeEmbed.getByText('Zero styling breaks when pasted onto our live storefront.')).toBeVisible();
    await expect(freeEmbed.getByText('Powered by LuvioIQ')).toBeVisible();
    const h3FontSize = await freeEmbed.locator('h3.sc-title').evaluate((el) => getComputedStyle(el).fontSize);
    expect(h3FontSize).not.toBe('96px');

    // 2. Pro FOMO widget: renders floating toast, hides badge, dismissible
    const proFomo = page.locator('#pro-fomo luvioiq-embed');
    await expect(proFomo.locator('.sc-fomo-quote')).toBeVisible();
    await expect(proFomo.getByText('Powered by LuvioIQ')).toHaveCount(0);
    await proFomo.locator('[data-fomo-close="true"]').click();
    await expect(proFomo.locator('.sc-fomo')).toHaveCount(0);

    // 3. Tour widget: advances interactive step inside Shadow DOM
    const tourEmbed = page.locator('#tour-embed luvioiq-embed');
    await expect(tourEmbed.getByText('Step One Welcome')).toBeVisible();
    await tourEmbed.locator('[data-next-step="true"]').click();
    await expect(tourEmbed.getByText('Step Two Summary')).toBeVisible();

    // 4. 3D widget: renders color swatches & Buy Now CTA inside Shadow DOM
    const d3Embed = page.locator('#threed-embed luvioiq-embed');
    await expect(d3Embed.locator('[data-swatch-hex="#2563EB"]')).toBeVisible();
    await expect(d3Embed.getByRole('link', { name: 'Buy Now' })).toBeVisible();
  });
});
