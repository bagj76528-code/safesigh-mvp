'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { isUiLang, type UiLang } from '@/types/contract';

const STORAGE_KEY_UI_LANG = 'playn_ui_lang';
const UI_LANG_EVENT = 'playn-ui-lang-change';

function subscribeUiLang(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY_UI_LANG) {
      callback();
    }
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener('popstate', callback);
  window.addEventListener(UI_LANG_EVENT, callback);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('popstate', callback);
    window.removeEventListener(UI_LANG_EVENT, callback);
  };
}

function getUiLangClientSnapshot(): UiLang {
  if (typeof window === 'undefined') return 'ko';
  const queryLang = new URLSearchParams(window.location.search)
    .get('lang')
    ?.trim()
    .toLowerCase();
  if (isUiLang(queryLang)) {
    return queryLang;
  }
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY_UI_LANG);
    if (isUiLang(stored)) {
      return stored;
    }
  } catch {
    // ignore storage access errors
  }
  return 'ko';
}

function getUiLangServerSnapshot(): UiLang {
  return 'ko';
}

export function setUiLang(next: UiLang): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_UI_LANG, next);
  } catch {
    // ignore storage access errors
  }
  try {
    const url = new URL(window.location.href);
    if (next === 'en') {
      url.searchParams.set('lang', 'en');
    } else {
      url.searchParams.delete('lang');
    }
    window.history.replaceState(
      window.history.state,
      '',
      `${url.pathname}${url.search}${url.hash}`,
    );
  } catch {
    // ignore history errors
  }
  window.dispatchEvent(new Event(UI_LANG_EVENT));
}

export function withLangHref(path: string, lang: UiLang): string {
  if (lang !== 'en') return path;
  const separator = path.includes('?') ? '&' : '?';
  return `${path}${separator}lang=en`;
}

export function useUiLang(): readonly [UiLang, (next: UiLang) => void] {
  const lang = useSyncExternalStore(
    subscribeUiLang,
    getUiLangClientSnapshot,
    getUiLangServerSnapshot,
  );

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const updateLang = useCallback((next: UiLang) => {
    setUiLang(next);
  }, []);

  return [lang, updateLang] as const;
}
