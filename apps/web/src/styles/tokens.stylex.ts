import * as stylex from '@stylexjs/stylex';

export const brandVars = stylex.defineVars({
  primary: 'var(--brand-primary, #6366F1)',
  secondary: 'var(--brand-secondary, #10B981)',
  bg: 'var(--brand-bg, #09090B)',
  text: 'var(--brand-text, #FAFAFA)',
  fontHeading: 'var(--brand-font-heading, "Plus Jakarta Sans", system-ui, sans-serif)',
  fontBody: 'var(--brand-font-body, "Inter", system-ui, sans-serif)',
});

export const studioStyles = stylex.create({
  shell: {
    fontFamily: brandVars.fontBody,
    minHeight: '100vh',
    backgroundColor: '#09090B',
    color: '#FAFAFA',
  },
  fluidHeading: {
    fontFamily: brandVars.fontHeading,
    fontSize: 'clamp(1.25rem, 1.8vw + 0.75rem, 2.15rem)',
    lineHeight: 1.2,
    letterSpacing: '-0.02em',
  },
  autoGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
    gap: '1.25rem',
  },
  brandButton: {
    backgroundColor: brandVars.primary,
    color: '#FFFFFF',
    borderRadius: '12px',
    fontFamily: brandVars.fontBody,
    fontWeight: 600,
    transitionProperty: 'transform, filter',
    transitionDuration: '140ms',
    cursor: 'pointer',
    ':hover': {
      filter: 'brightness(1.08)',
    },
    ':active': {
      transform: 'scale(0.98)',
    },
  },
  brandBadge: {
    backgroundColor: 'color-mix(in srgb, var(--brand-primary, #6366F1) 18%, transparent)',
    color: brandVars.primary,
    borderColor: 'color-mix(in srgb, var(--brand-primary, #6366F1) 42%, transparent)',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderRadius: '9999px',
  },
  studioCard: {
    borderRadius: '16px',
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'rgba(148, 163, 184, 0.16)',
    containerType: 'inline-size',
  },
});
