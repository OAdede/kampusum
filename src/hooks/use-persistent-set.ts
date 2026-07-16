"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";

type Store = { listeners: Set<() => void> };

const stores = new Map<string, Store>();
let storageListenerReady = false;

function getStore(key: string): Store {
  const existing = stores.get(key);
  if (existing) return existing;
  const store = { listeners: new Set<() => void>() };
  stores.set(key, store);
  return store;
}

function notify(key: string) {
  for (const listener of getStore(key).listeners) listener();
}

function ensureStorageListener() {
  if (storageListenerReady) return;
  storageListenerReady = true;
  window.addEventListener("storage", (event) => {
    if (event.key) notify(event.key);
  });
}

export function usePersistentSet(storageKey: string, initialItems: string[] = []) {
  const initialSerialized = JSON.stringify([...new Set(initialItems)]);
  const subscribe = useCallback((onStoreChange: () => void) => {
    ensureStorageListener();
    const store = getStore(storageKey);
    store.listeners.add(onStoreChange);
    return () => {
      store.listeners.delete(onStoreChange);
    };
  }, [storageKey]);

  const getSnapshot = useCallback(
    () => window.localStorage.getItem(storageKey) || "[]",
    [storageKey],
  );
  const serialized = useSyncExternalStore(subscribe, getSnapshot, () => "[]");

  useEffect(() => {
    if (window.localStorage.getItem(storageKey) === initialSerialized) return;
    window.localStorage.setItem(storageKey, initialSerialized);
    notify(storageKey);
  }, [initialSerialized, storageKey]);
  const items = useMemo(() => {
    try {
      return new Set(JSON.parse(serialized) as string[]);
    } catch {
      return new Set<string>();
    }
  }, [serialized]);

  const toggle = useCallback(
    (id: string) => {
      const next = new Set(items);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      window.localStorage.setItem(storageKey, JSON.stringify([...next]));
      notify(storageKey);
    },
    [items, storageKey],
  );

  return { items, toggle };
}
