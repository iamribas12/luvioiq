import type { SiteLang } from '../i18n/translations';

export function CountryFlag({
  code,
  size = 18,
}: {
  code: SiteLang;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className="shrink-0 rounded-full ring-1 ring-black/15 dark:ring-white/20"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={`flag-clip-${code}-${size}`}>
          <circle cx="12" cy="12" r="12" />
        </clipPath>
      </defs>
      <g clipPath={`url(#flag-clip-${code}-${size})`}>
        {code === 'en' && (
          <>
            <rect width="24" height="24" fill="#FFFFFF" />
            {[0, 4, 8, 12, 16, 20].map((y) => (
              <rect key={y} y={y} width="24" height="2.2" fill="#B22234" />
            ))}
            <rect width="12" height="12.5" fill="#3C3B6E" />
            <circle cx="3.5" cy="3.5" r="0.9" fill="#FFFFFF" />
            <circle cx="7.5" cy="3.5" r="0.9" fill="#FFFFFF" />
            <circle cx="5.5" cy="6.2" r="0.9" fill="#FFFFFF" />
            <circle cx="3.5" cy="9" r="0.9" fill="#FFFFFF" />
            <circle cx="7.5" cy="9" r="0.9" fill="#FFFFFF" />
          </>
        )}

        {code === 'es' && (
          <>
            <rect width="24" height="6" fill="#AA151B" />
            <rect y="6" width="24" height="12" fill="#F1BF00" />
            <rect y="18" width="24" height="6" fill="#AA151B" />
            <circle cx="7.5" cy="12" r="2.2" fill="#AA151B" />
          </>
        )}

        {code === 'zh' && (
          <>
            <rect width="24" height="24" fill="#DE2910" />
            <polygon points="6,4 6.9,6.8 9.8,6.8 7.4,8.4 8.3,11.2 6,9.5 3.7,11.2 4.6,8.4 2.2,6.8 5.1,6.8" fill="#FFDE00" />
            <circle cx="12" cy="4.5" r="0.9" fill="#FFDE00" />
            <circle cx="13.8" cy="6.8" r="0.9" fill="#FFDE00" />
            <circle cx="13.5" cy="9.6" r="0.9" fill="#FFDE00" />
            <circle cx="11.5" cy="11.5" r="0.9" fill="#FFDE00" />
          </>
        )}

        {code === 'hi' && (
          <>
            <rect width="24" height="8" fill="#FF9933" />
            <rect y="8" width="24" height="8" fill="#FFFFFF" />
            <rect y="16" width="24" height="8" fill="#138808" />
            <circle cx="12" cy="12" r="2.8" fill="none" stroke="#000080" strokeWidth="1.2" />
            <circle cx="12" cy="12" r="0.8" fill="#000080" />
          </>
        )}

        {code === 'ar' && (
          <>
            <rect width="24" height="24" fill="#006C35" />
            <rect x="6" y="9" width="12" height="2" rx="1" fill="#FFFFFF" />
            <rect x="5" y="14.5" width="14" height="1.5" rx="0.7" fill="#FFFFFF" />
          </>
        )}

        {code === 'pt' && (
          <>
            <rect width="9.5" height="24" fill="#006600" />
            <rect x="9.5" width="14.5" height="24" fill="#FF0000" />
            <circle cx="9.5" cy="12" r="3.4" fill="#FFCC00" />
            <circle cx="9.5" cy="12" r="1.8" fill="#FFFFFF" />
          </>
        )}

        {code === 'fr' && (
          <>
            <rect width="8" height="24" fill="#002395" />
            <rect x="8" width="8" height="24" fill="#FFFFFF" />
            <rect x="16" width="8" height="24" fill="#ED2939" />
          </>
        )}

        {code === 'de' && (
          <>
            <rect width="24" height="8" fill="#000000" />
            <rect y="8" width="24" height="8" fill="#DD0000" />
            <rect y="16" width="24" height="8" fill="#FFCE00" />
          </>
        )}

        {code === 'ja' && (
          <>
            <rect width="24" height="24" fill="#FFFFFF" />
            <circle cx="12" cy="12" r="5.5" fill="#BC002D" />
          </>
        )}

        {code === 'ko' && (
          <>
            <rect width="24" height="24" fill="#FFFFFF" />
            <circle cx="12" cy="12" r="5" fill="#C60C30" />
            <path d="M7,12 A5,5 0 0,0 17,12 A2.5,2.5 0 0,1 12,12 A2.5,2.5 0 0,0 7,12 Z" fill="#003478" />
            <rect x="3.2" y="4.5" width="4" height="1.2" transform="rotate(-35 5.2 5.1)" fill="#000000" />
            <rect x="16.8" y="4.5" width="4" height="1.2" transform="rotate(35 18.8 5.1)" fill="#000000" />
            <rect x="3.2" y="18.3" width="4" height="1.2" transform="rotate(35 5.2 18.9)" fill="#000000" />
            <rect x="16.8" y="18.3" width="4" height="1.2" transform="rotate(-35 18.8 18.9)" fill="#000000" />
          </>
        )}

        {code === 'it' && (
          <>
            <rect width="8" height="24" fill="#009246" />
            <rect x="8" width="8" height="24" fill="#FFFFFF" />
            <rect x="16" width="8" height="24" fill="#CE2B37" />
          </>
        )}

        {code === 'nl' && (
          <>
            <rect width="24" height="8" fill="#AE1C28" />
            <rect y="8" width="24" height="8" fill="#FFFFFF" />
            <rect y="16" width="24" height="8" fill="#21468B" />
          </>
        )}

        {code === 'tr' && (
          <>
            <rect width="24" height="24" fill="#E30A17" />
            <circle cx="10.5" cy="12" r="5" fill="#FFFFFF" />
            <circle cx="11.8" cy="12" r="4" fill="#E30A17" />
            <polygon points="15.8,9.8 16.4,11.4 18.1,11.4 16.7,12.4 17.2,14 15.8,13 14.4,14 14.9,12.4 13.5,11.4 15.2,11.4" fill="#FFFFFF" />
          </>
        )}

        {code === 'pl' && (
          <>
            <rect width="24" height="12" fill="#FFFFFF" />
            <rect y="12" width="24" height="12" fill="#DC143C" />
          </>
        )}

        {code === 'id' && (
          <>
            <rect width="24" height="12" fill="#CE1126" />
            <rect y="12" width="24" height="12" fill="#FFFFFF" />
          </>
        )}
      </g>
    </svg>
  );
}
