export type LangCode = 'bn' | 'en';

export const LANG_STORAGE_KEY = 'court_legacy_lang_v1';

export function getActiveLang(): LangCode {
  if (typeof window === 'undefined') return 'bn';
  try {
    return window.localStorage.getItem(LANG_STORAGE_KEY) === 'en' ? 'en' : 'bn';
  } catch {
    return 'bn';
  }
}

export function pickLang(bn: string, en: string, override?: LangCode): string {
  const active = override ?? getActiveLang();
  return active === 'en' ? en : bn;
}
