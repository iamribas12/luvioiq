import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  SITE_LANGUAGES,
  TRANSLATIONS,
  type SiteLang,
  type TranslationKey,
} from '../i18n/translations';

export { SITE_LANGUAGES, type SiteLang, type TranslationKey };
export type SiteTheme = 'dark' | 'light';

interface SitePreferencesContextValue {
  theme: SiteTheme;
  setTheme: (theme: SiteTheme) => void;
  toggleTheme: () => void;
  lang: SiteLang;
  setLang: (lang: SiteLang) => void;
  t: (key: TranslationKey) => string;
}

const SitePreferencesContext = createContext<SitePreferencesContextValue | null>(null);

export function SitePreferencesProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<SiteTheme>(() => {
    try {
      const saved = localStorage.getItem('luvioiq_theme');
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [lang, setLang] = useState<SiteLang>(() => {
    try {
      const saved = localStorage.getItem('luvioiq_lang') as SiteLang | null;
      return saved && saved in TRANSLATIONS ? saved : 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('luvioiq_theme', theme);
    } catch {
      // ignore storage quota errors
    }
    document.documentElement.dataset.siteTheme = theme;
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem('luvioiq_lang', lang);
    } catch {
      // ignore storage quota errors
    }
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  const value = useMemo<SitePreferencesContextValue>(
    () => ({
      theme,
      setTheme,
      toggleTheme: () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark')),
      lang,
      setLang,
      t: (key: TranslationKey) => TRANSLATIONS[lang][key] ?? TRANSLATIONS.en[key],
    }),
    [theme, lang],
  );

  return (
    <SitePreferencesContext.Provider value={value}>
      {children}
    </SitePreferencesContext.Provider>
  );
}

export function useSitePreferences(): SitePreferencesContextValue {
  const ctx = useContext(SitePreferencesContext);
  if (!ctx) {
    throw new Error('useSitePreferences must be used inside SitePreferencesProvider');
  }
  return ctx;
}
