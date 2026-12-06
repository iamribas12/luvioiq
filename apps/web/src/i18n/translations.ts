import { AR_DICT, ES_DICT, HI_DICT, PT_DICT, ZH_DICT } from './localesA';
import { DE_DICT, FR_DICT, IT_DICT, JA_DICT, KO_DICT } from './localesB';
import { ID_DICT, NL_DICT, PL_DICT, TR_DICT } from './localesC';
import {
  EN_DICT,
  SITE_LANGUAGES,
  type Dictionary,
  type SiteLang,
  type TranslationKey,
} from './types';

export { SITE_LANGUAGES, type SiteLang, type TranslationKey };

export const TRANSLATIONS: Record<SiteLang, Dictionary> = {
  en: EN_DICT,
  es: ES_DICT,
  zh: ZH_DICT,
  hi: HI_DICT,
  ar: AR_DICT,
  pt: PT_DICT,
  fr: FR_DICT,
  de: DE_DICT,
  ja: JA_DICT,
  ko: KO_DICT,
  it: IT_DICT,
  nl: NL_DICT,
  tr: TR_DICT,
  pl: PL_DICT,
  id: ID_DICT,
};
