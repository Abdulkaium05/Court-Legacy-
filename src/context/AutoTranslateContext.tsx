import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useLanguage } from './LanguageContext';

const TX_CACHE_KEY = 'court_legacy_tx_en_v1';
const BENGALI_REGEX = /[\u0980-\u09FF]/;
const MAX_LOCAL_CACHE = 1500;
const BATCH_DEBOUNCE_MS = 90;
const MAX_BATCH_SIZE = 50;
const FAILURE_COOLDOWN_MS = 30_000;

interface AutoTranslateContextValue {
  /** Translates Bengali dynamic text (names, posts, titles, bios) to English when lang === 'en'. */
  tx: (text?: string | null) => string;
  /** Pre-queues multiple dynamic texts for background batch translation when lang === 'en'. */
  txMany: (texts: Array<string | null | undefined>) => void;
  /** Whether a background translation batch is currently in flight. */
  isTranslating: boolean;
  /** Last translation error message, if any. */
  translationError: string | null;
}

const AutoTranslateContext = createContext<AutoTranslateContextValue | null>(null);

function loadCache(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(TX_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof k === 'string' && typeof v === 'string' && v.trim()) {
        out[k] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

function saveCache(cache: Record<string, string>) {
  if (typeof window === 'undefined') return;
  try {
    const entries = Object.entries(cache);
    const trimmed =
      entries.length > MAX_LOCAL_CACHE
        ? Object.fromEntries(entries.slice(entries.length - MAX_LOCAL_CACHE))
        : cache;
    window.localStorage.setItem(TX_CACHE_KEY, JSON.stringify(trimmed));
  } catch {
    // localStorage quota exceeded or unavailable
  }
}

export const AutoTranslateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { lang } = useLanguage();
  const cacheRef = useRef<Record<string, string>>(loadCache());
  const pendingRef = useRef<Set<string>>(new Set());
  const inFlightRef = useRef<Set<string>>(new Set());
  const failedAtRef = useRef<Map<string, number>>(new Map());
  const timerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const activeRequestsRef = useRef(0);

  const [cacheVersion, setCacheVersion] = useState(0);
  const [isTranslating, setIsTranslating] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const flushQueue = useCallback(async () => {
    if (pendingRef.current.size === 0) return;

    const batch: string[] = [];
    for (const item of Array.from(pendingRef.current)) {
      pendingRef.current.delete(item);
      if (cacheRef.current[item] || inFlightRef.current.has(item)) continue;
      const lastFail = failedAtRef.current.get(item);
      if (lastFail && Date.now() - lastFail < FAILURE_COOLDOWN_MS) continue;
      inFlightRef.current.add(item);
      batch.push(item);
      if (batch.length >= MAX_BATCH_SIZE) break;
    }

    if (batch.length === 0) return;

    // Schedule another flush immediately if more items remain queued
    if (pendingRef.current.size > 0 && timerRef.current === null) {
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        void flushQueue();
      }, BATCH_DEBOUNCE_MS);
    }

    activeRequestsRef.current += 1;
    if (mountedRef.current) setIsTranslating(true);

    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texts: batch, targetLang: 'en' }),
      });

      if (!response.ok) {
        const errPayload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(errPayload?.error || `Translation failed (${response.status})`);
      }

      const data = (await response.json()) as { translations?: Record<string, string> };
      const map = data?.translations ?? {};
      let updated = false;

      for (const src of batch) {
        const dst = map[src];
        if (typeof dst === 'string' && dst.trim()) {
          cacheRef.current[src] = dst.trim();
          failedAtRef.current.delete(src);
          updated = true;
        }
      }

      if (updated) {
        saveCache(cacheRef.current);
        if (mountedRef.current) {
          setTranslationError(null);
          setCacheVersion((v) => v + 1);
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Auto-translation unavailable.';
      const now = Date.now();
      for (const src of batch) {
        failedAtRef.current.set(src, now);
      }
      if (mountedRef.current) {
        setTranslationError(message);
      }
      console.warn('[AutoTranslate]', message);
    } finally {
      for (const src of batch) {
        inFlightRef.current.delete(src);
      }
      activeRequestsRef.current = Math.max(0, activeRequestsRef.current - 1);
      if (mountedRef.current && activeRequestsRef.current === 0) {
        setIsTranslating(false);
      }
    }
  }, []);

  const scheduleFlush = useCallback(() => {
    if (timerRef.current !== null || pendingRef.current.size === 0) return;
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      void flushQueue();
    }, BATCH_DEBOUNCE_MS);
  }, [flushQueue]);

  const enqueueText = useCallback(
    (cleaned: string) => {
      if (cacheRef.current[cleaned] || inFlightRef.current.has(cleaned)) return;
      const lastFail = failedAtRef.current.get(cleaned);
      if (lastFail && Date.now() - lastFail < FAILURE_COOLDOWN_MS) return;
      if (!pendingRef.current.has(cleaned)) {
        pendingRef.current.add(cleaned);
        scheduleFlush();
      }
    },
    [scheduleFlush]
  );

  const tx = useCallback(
    (text?: string | null): string => {
      if (!text) return '';
      if (lang !== 'en') return text;
      const cleaned = text.trim();
      if (!cleaned || !BENGALI_REGEX.test(cleaned)) return text;

      const hit = cacheRef.current[cleaned];
      if (hit) {
        // Preserve leading/trailing whitespace if present
        if (text === cleaned) return hit;
        return text.replace(cleaned, hit);
      }

      enqueueText(cleaned);
      return text;
    },
    // cacheVersion forces updated tx identity so memoized views re-render once translations arrive
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang, enqueueText, cacheVersion]
  );

  const txMany = useCallback(
    (texts: Array<string | null | undefined>) => {
      if (lang !== 'en') return;
      for (const text of texts) {
        if (!text) continue;
        const cleaned = text.trim();
        if (!cleaned || !BENGALI_REGEX.test(cleaned)) continue;
        enqueueText(cleaned);
      }
    },
    [lang, enqueueText]
  );

  const value = useMemo<AutoTranslateContextValue>(
    () => ({ tx, txMany, isTranslating, translationError }),
    [tx, txMany, isTranslating, translationError]
  );

  return <AutoTranslateContext.Provider value={value}>{children}</AutoTranslateContext.Provider>;
};

export function useAutoTranslate(): AutoTranslateContextValue {
  const ctx = useContext(AutoTranslateContext);
  if (!ctx) {
    return {
      tx: (text) => text ?? '',
      txMany: () => {},
      isTranslating: false,
      translationError: null,
    };
  }
  return ctx;
}
