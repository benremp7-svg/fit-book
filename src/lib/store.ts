import { ownedByDefault } from '../data';
import { useSyncExternalStore } from 'react';

/** Tiny localStorage-backed set store. Never throws: storage may be blocked or full. */
function createSetStore<T extends string | number>(key: string, fallback: T[] = [], fix: (v: unknown[]) => T[] = (v) => v as T[]) {
  let value: T[] = read();
  const listeners = new Set<() => void>();

  function read(): T[] {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? fix(parsed) : fallback;
    } catch {
      return fallback;
    }
  }
  function write(next: T[]) {
    value = next;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* storage unavailable: keep in memory only */
    }
    listeners.forEach((l) => l());
  }
  const subscribe = (l: () => void) => {
    listeners.add(l);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) {
        value = read();
        l();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(l);
      window.removeEventListener('storage', onStorage);
    };
  };
  return {
    use: () => useSyncExternalStore(subscribe, () => value, () => value),
    toggle: (item: T) => write(value.includes(item) ? value.filter((v) => v !== item) : [...value, item]),
    has: (item: T) => value.includes(item),
    clear: () => write([]),
  };
}

/** Saved looks: "23" for an outfit, "23:2" for its second variant. Older saves were plain numbers. */
export const savedStore = createSetStore<string>('fb-saved', [], (v) => [...new Set(v.map(String))]);
export const boughtStore = createSetStore<string>('fb-bought');
/** Piece ids marked "I own this" on this device. Starts from the pieces the book marks as owned. */
export const ownedStore = createSetStore<string>('fb-owned', ownedByDefault);

export type ThemePref = 'system' | 'light' | 'dark';
let theme: ThemePref = (() => {
  try {
    const t = localStorage.getItem('fb-theme');
    return t === 'light' || t === 'dark' ? t : 'system';
  } catch {
    return 'system';
  }
})();
const themeListeners = new Set<() => void>();
export const themeStore = {
  use: () =>
    useSyncExternalStore(
      (l) => (themeListeners.add(l), () => themeListeners.delete(l)),
      () => theme,
      () => theme,
    ),
  set(next: ThemePref) {
    theme = next;
    try {
      if (next === 'system') localStorage.removeItem('fb-theme');
      else localStorage.setItem('fb-theme', next);
    } catch {
      /* ignore */
    }
    if (next === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = next;
    themeListeners.forEach((l) => l());
  },
};
