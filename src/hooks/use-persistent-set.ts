"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  applyServerSetDelta,
  parseIdSet,
  serializeIdSet,
  toggleIdInSet,
} from "@/hooks/use-persistent-set-core";

// Same-tab fan-out: every hook instance bound to a key is notified when that
// key changes so sibling instances stay in sync without a page reload.
const listenersByKey = new Map<string, Set<() => void>>();
let crossTabListenerBound = false;

function notifyKey(storageKey: string) {
  const listeners = listenersByKey.get(storageKey);
  if (listeners) for (const listener of listeners) listener();
}

function readStored(storageKey: string): string | null {
  try {
    return window.localStorage.getItem(storageKey);
  } catch {
    return null;
  }
}

function writeStored(storageKey: string, serialized: string) {
  try {
    window.localStorage.setItem(storageKey, serialized);
  } catch {
    // Storage can be unavailable (private mode / disabled); the in-memory
    // state still drives the UI, so this is a safe no-op.
  }
}

export function usePersistentSet(storageKey: string, initialItems: string[] = []) {
  const serverSerialized = serializeIdSet(initialItems);
  // Seed from the server-provided ids so SSR and the first hydrated paint are
  // already correct (no empty-state flash) and identical on server and client
  // (no hydration mismatch). localStorage is never read into the initial render.
  const [serialized, setSerialized] = useState(serverSerialized);
  const serverRef = useRef(serverSerialized);
  const latestRef = useRef(serverSerialized);

  useEffect(() => {
    latestRef.current = serialized;
  }, [serialized]);

  // Apply only the delta between consecutive server snapshots. This adds ids
  // from newly paginated rows and removes genuine server deletions without
  // clobbering optimistic save/like choices made since the previous snapshot.
  useEffect(() => {
    if (serverRef.current !== serverSerialized) {
      const merged = serializeIdSet(applyServerSetDelta(
        parseIdSet(latestRef.current),
        parseIdSet(serverRef.current),
        parseIdSet(serverSerialized),
      ));
      serverRef.current = serverSerialized;
      latestRef.current = merged;
      setSerialized(merged);
    }
  }, [serverSerialized]);

  // Propagate later optimistic toggles across sibling instances (same tab) and
  // other tabs (storage event). This only fires in response to an actual
  // toggle, so it can never clobber the server-seeded initial render.
  useEffect(() => {
    const listener = () => {
      const stored = readStored(storageKey);
      if (stored !== null) setSerialized(stored);
    };
    let listeners = listenersByKey.get(storageKey);
    if (!listeners) {
      listeners = new Set();
      listenersByKey.set(storageKey, listeners);
    }
    listeners.add(listener);

    if (!crossTabListenerBound) {
      crossTabListenerBound = true;
      window.addEventListener("storage", (event) => {
        if (event.key) notifyKey(event.key);
      });
    }

    return () => {
      listeners.delete(listener);
    };
  }, [storageKey]);

  const items = useMemo(() => parseIdSet(serialized), [serialized]);

  const toggle = useCallback(
    (id: string) => {
      const next = serializeIdSet(toggleIdInSet(parseIdSet(latestRef.current), id));
      latestRef.current = next;
      setSerialized(next);
      writeStored(storageKey, next);
      notifyKey(storageKey);
    },
    [storageKey],
  );

  return { items, toggle };
}
