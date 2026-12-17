import { useSyncExternalStore } from "react";

export interface LocalStore<T> {
  get: () => T;
  set: (value: T) => void;
  subscribe: (listener: () => void) => () => void;
  initial: T;
}

/** localStorage üzerinde küçük, sekmeler arası eşitlenen bir durum deposu. */
export function createLocalStore<T>(key: string, initial: T): LocalStore<T> {
  let cache = initial;
  let loaded = false;
  const listeners = new Set<() => void>();

  const load = () => {
    try {
      const raw = window.localStorage.getItem(key);
      cache = raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      cache = initial;
    }
  };

  return {
    initial,
    get() {
      if (!loaded && typeof window !== "undefined") {
        loaded = true;
        load();
        window.addEventListener("storage", (e) => {
          if (e.key === key) {
            load();
            listeners.forEach((l) => l());
          }
        });
      }
      return cache;
    },
    set(value) {
      cache = value;
      loaded = true;
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // depolama kapalıysa yalnızca bellekte tutulur
      }
      listeners.forEach((l) => l());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export function useLocalStore<T>(store: LocalStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, () => store.initial);
}