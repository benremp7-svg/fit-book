import { useSyncExternalStore } from 'react';

/** Tiny localStorage-backed set store. Never throws: storage may be blocked or full. */
function createSetStore<T extends string | number>(key: string) {
  let value: T[] = read();
  const listeners = new Set<() => void>();

  function read(): T[] {
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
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

export const savedStore = createSetStore<number>('fb-saved');
export const boughtStore = createSetStore<string>('fb-bought');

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
