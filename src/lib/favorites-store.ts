"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  FAVORITES_STORAGE_KEY,
  addFavorite,
  parseFavorites,
  removeFavorite,
  toggleFavorite,
} from "./favorites-core";

type Listener = () => void;

const EMPTY: readonly string[] = Object.freeze([]);
const listeners = new Set<Listener>();
let cache: readonly string[] | null = null;

function read(): readonly string[] {
  try {
    return parseFavorites(window.localStorage.getItem(FAVORITES_STORAGE_KEY));
  } catch {
    // Storage can be unavailable (privacy mode, disabled cookies).
    return EMPTY;
  }
}

function emit(): void {
  for (const listener of listeners) listener();
}

function write(next: readonly string[]): void {
  cache = next;
  try {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Keep the in-memory state even if persisting fails.
  }
  emit();
}

function onStorage(event: StorageEvent): void {
  if (event.key === FAVORITES_STORAGE_KEY || event.key === null) {
    cache = read();
    emit();
  }
}

function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): readonly string[] {
  if (cache === null) cache = read();
  return cache;
}

function getServerSnapshot(): readonly string[] {
  return EMPTY;
}

export const favoritesStore = {
  toggle(slug: string) {
    write(toggleFavorite(getSnapshot(), slug));
  },
  add(slug: string) {
    write(addFavorite(getSnapshot(), slug));
  },
  remove(slug: string) {
    write(removeFavorite(getSnapshot(), slug));
  },
  clear() {
    write(EMPTY);
  },
  /** Puts back a previous list (undo). */
  restore(list: readonly string[]) {
    write([...list]);
  },
  /** Test helper: drop the in-memory cache so the next read hits storage. */
  reset() {
    cache = null;
  },
};

/**
 * Hydration-safe favorites hook: the server and the first client render both
 * see an empty list, then React re-renders with the stored list.
 */
export function useFavorites() {
  const favorites = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const isFavorite = useCallback((slug: string) => favorites.includes(slug), [favorites]);
  return {
    favorites,
    isFavorite,
    toggle: favoritesStore.toggle,
    remove: favoritesStore.remove,
    clear: favoritesStore.clear,
    restore: favoritesStore.restore,
  };
}

const noopSubscribe = () => () => {};

/** True only after hydration on the client. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}
