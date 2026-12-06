interface LuvioLogoProps {
  className?: string;
}

export function LuvioLogo({ className = 'h-6 w-auto' }: LuvioLogoProps) {
  return (
    <img
      src="/luvio-mark.webp"
      alt="LuvioIQ"
      width={126}
      height={96}
      decoding="async"
      fetchPriority="high"
      className={`select-none object-contain ${className}`}
    />
  );
}

export function LuvioWordmark({
  isDark = true,
  className = 'h-7 w-auto',
}: {
  isDark?: boolean;
  className?: string;
}) {
  return (
    <img
      src={isDark ? '/luvio-logo-dark.webp' : '/luvio-logo-light.webp'}
      alt="LuvioIQ"
      width={488}
      height={96}
      decoding="async"
      fetchPriority="high"
      className={`select-none object-contain ${className}`}
    />
  );
}

export function ShowCraftLogo({ className = 'h-5 w-auto' }: LuvioLogoProps) {
  return <LuvioLogo className={className} />;
}
