"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";

const STORAGE_EVENT = "kampusum-storage";

export function usePersistentSet(storageKey: string, initialItems: string[] = []) {
  const initialSerialized = JSON.stringify([...new Set(initialItems)]);
  const subscribe = useCallback((onStoreChange: () => void) => {
    const handleCustomEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ key: string }>).detail;
      if (detail?.key === storageKey) onStoreChange();
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === storageKey) onStoreChange();
    };

    window.addEventListener(STORAGE_EVENT, handleCustomEvent);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(STORAGE_EVENT, handleCustomEvent);
      window.removeEventListener("storage", handleStorage);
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
    window.dispatchEvent(new CustomEvent(STORAGE_EVENT, { detail: { key: storageKey } }));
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
      window.dispatchEvent(new CustomEvent(STORAGE_EVENT, { detail: { key: storageKey } }));
    },
    [items, storageKey],
  );

  return { items, toggle };
}
