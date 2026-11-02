"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SHOTS } from "@/components/hero/fake-shots";

export type DemoItem = { id: number; kind: number; takenAt: number; pinned?: boolean };

// Applies the history limit: the oldest unpinned screenshots drop off; pinned ones always stay.
function keepWithin(list: DemoItem[], limit: number) {
  let room = Math.max(limit - list.filter((i) => i.pinned).length, 0);
  return list.filter((i) => i.pinned || room-- > 0);
}
export type ExitStyle = { kind: "fade" | "none"; delay?: number };

const UNDO_MS = 5000;
export const LIMITS = [10, 20, 50] as const;
export const CLEANUPS = ["Never", "After 1 day", "After 1 week"] as const;

const TICK = 30_000;

/*
  Times are measured from page load (the clock advances in TICK steps), which
  keeps the render pure for prerendering and is precise enough for "3m ago".
*/
// Screenshots already in the tray before the story's three arrive, so the panel
// opens on a real list. The story draws these same rows under A, B and C.
export const OLDER_ITEMS: DemoItem[] = [
  { id: 4, kind: 3, takenAt: -9 * 60_000 },
  { id: 5, kind: 7, takenAt: -14 * 60_000 },
  { id: 6, kind: 4, takenAt: -26 * 60_000 },
  { id: 7, kind: 5, takenAt: -48 * 60_000 },
  { id: 8, kind: 6, takenAt: -75 * 60_000 },
];

// Matches the end of the story: C newest, then B, then A, then the older ones.
const INITIAL_ITEMS: DemoItem[] = [
  { id: 3, kind: 0, takenAt: 0 },
  { id: 2, kind: 2, takenAt: -2 * 60_000 },
  { id: 1, kind: 1, takenAt: -5 * 60_000 },
  ...OLDER_ITEMS,
];

export function useTrayDemo() {
  const [now, setNow] = useState(0);
  const [items, setItems] = useState<DemoItem[]>(INITIAL_ITEMS);
  // Settings, as in the app. The history limit really trims the demo stack.
  const [limit, setLimitState] = useState<number>(20);
  const [cleanup, setCleanup] = useState<(typeof CLEANUPS)[number]>("Never");
  const [launchAtLogin, setLaunchAtLogin] = useState(true);
  const [undo, setUndo] = useState<{ snapshot: DemoItem[]; removed: number } | null>(null);
  // Drives the menu bar icon's drop-and-settle and the "New" badge on the latest capture.
  const [captures, setCaptures] = useState(0);
  const [freshId, setFreshId] = useState<number | null>(null);
  const freshTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const exits = useRef(new Map<number, ExitStyle>());
  const limitRef = useRef(limit);
  const nextId = useRef(10);
  const undoTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  // Relative times tick over while the page is open.
  useEffect(() => {
    const t = setInterval(() => setNow((n) => n + TICK), TICK);
    return () => clearInterval(t);
  }, []);

  const offerUndo = useCallback((snapshot: DemoItem[], removed: number) => {
    clearTimeout(undoTimer.current);
    setUndo({ snapshot, removed });
    undoTimer.current = setTimeout(() => setUndo(null), UNDO_MS);
  }, []);

  const remove = useCallback(
    (id: number, exit: ExitStyle = { kind: "fade" }) => {
      const prev = itemsRef.current;
      exits.current.set(id, exit);
      offerUndo(prev, 1);
      setItems(prev.filter((i) => i.id !== id));
    },
    [offerUndo],
  );

  // Clear All keeps pinned screenshots; that is what pinning is for.
  const clearAll = useCallback(() => {
    const prev = itemsRef.current;
    const gone = prev.filter((i) => !i.pinned);
    if (gone.length === 0) return;
    // Fade out from last to first, 30ms apart.
    gone.forEach((item, i) => exits.current.set(item.id, { kind: "fade", delay: (gone.length - 1 - i) * 0.03 }));
    offerUndo(prev, gone.length);
    setItems(prev.filter((i) => i.pinned));
  }, [offerUndo]);

  const togglePin = useCallback((id: number) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, pinned: !i.pinned } : i)));
  }, []);

  const unpinAll = useCallback(() => {
    setItems((prev) =>
      keepWithin(
        prev.map((i) => ({ ...i, pinned: false })),
        limitRef.current,
      ),
    );
  }, []);

  const restore = useCallback(() => {
    if (!undo) return;
    clearTimeout(undoTimer.current);
    setItems(undo.snapshot);
    setUndo(null);
  }, [undo]);

  const setLimit = useCallback((n: number) => {
    limitRef.current = n;
    setLimitState(n);
    // The oldest drop off, the same as when a new capture goes over the limit.
    setItems((prev) => keepWithin(prev, n));
  }, []);

  const nowRef = useRef(now);
  useEffect(() => {
    nowRef.current = now;
  }, [now]);

  const add = useCallback(() => {
    const takenAt = nowRef.current;
    const prev = itemsRef.current;
    const avoid = new Set(prev.slice(0, 4).map((i) => i.kind));
    const pool = SHOTS.map((_, k) => k).filter((k) => !avoid.has(k));
    const kind = pool[Math.floor(Math.random() * pool.length)];
    const id = nextId.current++;
    setItems(keepWithin([{ id, kind, takenAt }, ...prev], limitRef.current));
    setCaptures((c) => c + 1);
    setFreshId(id);
    clearTimeout(freshTimer.current);
    freshTimer.current = setTimeout(() => setFreshId(null), 1800);
  }, []);

  // Cmd+Z (Ctrl+Z elsewhere) undoes while the Undo bar is showing.
  useEffect(() => {
    if (!undo) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        restore();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, restore]);

  useEffect(
    () => () => {
      clearTimeout(undoTimer.current);
      clearTimeout(freshTimer.current);
    },
    [],
  );

  return {
    items,
    now,
    undo,
    exits,
    captures,
    freshId,
    settings: { limit, setLimit, cleanup, setCleanup, launchAtLogin, setLaunchAtLogin },
    add,
    remove,
    clearAll,
    togglePin,
    unpinAll,
    restore,
  };
}

export type TrayDemo = ReturnType<typeof useTrayDemo>;
