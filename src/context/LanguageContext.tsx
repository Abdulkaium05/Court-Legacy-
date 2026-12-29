import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { toBanglaNum } from '../utils/tournament';

export type AppLang = 'bn' | 'en';

const LANG_STORAGE_KEY = 'court_legacy_lang_v1';

interface LanguageContextValue {
  lang: AppLang;
  setLang: (next: AppLang) => void;
  toggleLang: () => void;
  t: (bn: string, en: string) => string;
  num: (value: number | string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function loadInitialLang(): AppLang {
  if (typeof window === 'undefined') return 'bn';
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    return saved === 'en' ? 'en' : 'bn';
  } catch {
    return 'bn';
  }
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLang>(loadInitialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // localStorage unavailable
    }
  }, [lang]);

  const setLang = useCallback((next: AppLang) => {
    setLangState(next === 'en' ? 'en' : 'bn');
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'bn' ? 'en' : 'bn'));
  }, []);

  const t = useCallback(
    (bn: string, en: string) => (lang === 'en' ? en : bn),
    [lang]
  );

  const num = useCallback(
    (value: number | string) => (lang === 'en' ? String(value) : toBanglaNum(value)),
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t, num }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: 'bn',
      setLang: () => {},
      toggleLang: () => {},
      t: (bn) => bn,
      num: (v) => toBanglaNum(v),
    };
  }
  return ctx;
}
