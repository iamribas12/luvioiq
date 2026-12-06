export type EcosystemTab = 'all' | 'ecommerce' | 'builders' | 'cms';

export function PlatformLogoMark({ id }: { id: string }) {
  switch (id) {
    case 'Shopify':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#95BF47]" fill="currentColor">
          <path d="M18.7 6.5c-.1-.5-.5-.8-.9-.8h-2.1c-.4-1.6-1.7-2.7-3.4-2.7-1.7 0-3 1.1-3.4 2.7H6.8c-.4 0-.8.3-.9.8L4.2 19.6c-.1.7.4 1.4 1.2 1.4h13.2c.8 0 1.3-.7 1.2-1.4L18.7 6.5zm-6.4-1.9c.8 0 1.5.5 1.7 1.2h-3.4c.2-.7.9-1.2 1.7-1.2z" />
        </svg>
      );
    case 'Webflow':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#146EF5]" fill="currentColor">
          <path d="M19.5 6L15.8 18h-2.9l-1.9-6.6L8.4 18H5.5L3 6h2.8l1.6 7.4L9.9 6h2.5l2.2 7.5L16.7 6h2.8z" />
        </svg>
      );
    case 'WordPress':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#21759B]" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="9" />
          <path d="M6.5 9l3.2 8.2L12 11l2.3 6.2L17.5 9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'Framer':
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 text-zinc-900" fill="currentColor">
          <path d="M5 4h14v6h-7L5 4zm0 6h7l7 6H5v-6zm0 6h7v5l-7-5z" />
        </svg>
      );
    case 'Squarespace':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-zinc-900" fill="none" stroke="currentColor" strokeWidth="1.9">
          <path d="M6.5 14.5c2 2 5 2 7 0l3.5-3.5c1.5-1.5 1.5-4 0-5.5s-4-1.5-5.5 0L8 9" strokeLinecap="round" />
          <path d="M17.5 9.5c-2-2-5-2-7 0L7 13c-1.5 1.5-1.5 4 0 5.5s4 1.5 5.5 0l3.5-3.5" strokeLinecap="round" />
        </svg>
      );
    case 'Carrd':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#5B5FEF]" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="4" y="5" width="16" height="14" rx="3" />
          <path d="M8 10h8M8 14h5" strokeLinecap="round" />
        </svg>
      );
    case 'Bubble':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-zinc-900" fill="currentColor">
          <circle cx="7" cy="15" r="2.2" />
          <path d="M12.5 5a4.5 4.5 0 104.5 4.5A4.5 4.5 0 0012.5 5zm0 6.5a2 2 0 112-2 2 2 0 01-2 2z" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#2563EB]" fill="currentColor">
          <path d="M5 4h5l7 8-7 8H5l7-8-7-8zm10 0h4v16h-4V4z" />
        </svg>
      );
  }
}

export const PLATFORMS: Array<{ name: string; group: EcosystemTab }> = [
  { name: 'Shopify', group: 'ecommerce' },
  { name: 'Webflow', group: 'builders' },
  { name: 'WordPress', group: 'cms' },
  { name: 'Framer', group: 'builders' },
  { name: 'Squarespace', group: 'ecommerce' },
  { name: 'Carrd', group: 'builders' },
  { name: 'Bubble', group: 'cms' },
  { name: 'Kajabi', group: 'ecommerce' },
];

export const PLATFORM_GUIDES: Record<
  string,
  {
    targetTag: string;
    heading: string;
    where: string;
    steps: [string, string, string];
  }
> = {
  Shopify: {
    targetTag: 'shopify',
    heading: 'Shopify Online Store 2.0 Setup',
    where: 'Theme Editor → Custom Liquid Section or Product Page Template',
    steps: [
      'Open Shopify Admin → Online Store → Themes → Customize',
      'Add a Custom Liquid section on your product or home page',
      'Paste the LuvioIQ embed code below and click Save',
    ],
  },
  Webflow: {
    targetTag: 'webflow',
    heading: 'Webflow Designer Setup',
    where: 'Add Elements Panel (+) → Components → Embed',
    steps: [
      'Open your Webflow page in Designer and press A',
      'Drag an Embed component into your testimonial or product section',
      'Paste the embed code below, save, and publish your site',
    ],
  },
  WordPress: {
    targetTag: 'wordpress',
    heading: 'WordPress Block & WooCommerce Setup',
    where: 'Page Editor (+) → Custom HTML Block or Site Header',
    steps: [
      'Edit any page or product layout in the WordPress editor',
      'Insert a Custom HTML block where the showcase should appear',
      'Paste the LuvioIQ embed code below and click Update',
    ],
  },
  Framer: {
    targetTag: 'framer',
    heading: 'Framer Visual Site Setup',
    where: 'Insert Menu → Utility → Embed Component',
    steps: [
      'Open your Framer canvas and click Insert → Embed',
      'Switch the Embed type to HTML in the right-hand inspector',
      'Paste the LuvioIQ code below and publish your page',
    ],
  },
  Squarespace: {
    targetTag: 'squarespace',
    heading: 'Squarespace Page Block Setup',
    where: 'Page Editor → Add Block → Code Block',
    steps: [
      'Open any page section in Squarespace and click Add Block',
      'Choose the Code block and place it above checkout or FAQ',
      'Paste the LuvioIQ code below and save your changes',
    ],
  },
  Carrd: {
    targetTag: 'carrd',
    heading: 'Carrd One-Page Site Setup',
    where: 'Add Element (+) → Embed → Inline Code',
    steps: [
      'Click + in your Carrd builder and choose Embed',
      'Keep Style set to Inline and paste the LuvioIQ tag below',
      'Click Done and publish your live landing page',
    ],
  },
  Bubble: {
    targetTag: 'bubble',
    heading: 'Bubble Web App Setup',
    where: 'Visual Elements → HTML Element',
    steps: [
      'Drag an HTML element onto your Bubble page container',
      'Paste the LuvioIQ embed code below into the appearance panel',
      'Check Display as an iframe = Off for clean responsive sizing',
    ],
  },
  Kajabi: {
    targetTag: 'kajabi',
    heading: 'Kajabi Funnel & Offer Page Setup',
    where: 'Page Builder → Add Section → Custom Code',
    steps: [
      'Open your Kajabi landing or offer checkout page editor',
      'Add a Custom Code block right beside your pricing summary',
      'Paste the LuvioIQ embed code below and hit Save',
    ],
  },
};

export function buildEmbedSnippet({
  dataType,
  slug,
  target,
  layout,
}: {
  dataType: 'testimonials' | 'tour' | '3d' | 'social' | 'video';
  slug: string;
  target: string;
  layout?: string;
}) {
  const origin =
    import.meta.env.VITE_EMBED_CDN_URL ||
    (typeof window !== 'undefined' ? window.location.origin : 'https://app.luvioiq.com');
  const apiBase = import.meta.env.VITE_API_URL || '';
  const apiAttr = apiBase ? ` data-api-base="${apiBase}"` : '';
  const layoutAttr = dataType === 'testimonials' && layout ? ` data-layout="${layout}"` : '';
  return `<script src="${origin}/luvioiq-embed.js" data-type="${dataType}" data-target="${target}" data-id="${slug}"${layoutAttr}${apiAttr} async></script>`;
}
