import { DESK, P, PANEL_MAX_H, rowY } from "@/components/panel/panel-theme";

export const CAPTIONS = [
  "Your clipboard only remembers one.",
  "Tray keeps them all.",
  "Capture, collect, use.",
  "Go ahead, try it.",
] as const;

export const HOW_STEPS = [
  { title: "Capture", body: "Take a screenshot to the clipboard, the way you already do." },
  { title: "Collect", body: "Tray catches it and keeps it in your menu bar." },
  { title: "Use", body: "Copy it again, drag it into any app, or delete it." },
] as const;

/*
  Stage geometry in px, in the coordinates of the desktop slice (DESK) the panel
  sits on. Every card is one element the size of a full screenshot (SLOT_LARGE);
  it starts large and faded above the panel, and poses scale it down onto a list thumbnail. The inner layer is
  counter-scaled so a card shown in a thumbnail is center-cropped, not squashed.
*/
export const STAGE = { w: DESK.w, h: DESK.h };
export const PANEL = { x: DESK.panelX, y: DESK.panelY, w: P.w, h: PANEL_MAX_H };
export const SLOT_LARGE = { x: (DESK.w - 316) / 2, y: 104, w: 316, h: 190 };
// Thumbnail of list row i, matching the live panel's rows.
export const thumbRect = (i: number) => ({
  x: PANEL.x + P.pad + P.thumbInset,
  y: PANEL.y + rowY(i) + P.thumbInset,
  w: P.thumbW,
  h: P.thumbH,
});

type Rect = { x: number; y: number; w: number; h: number };

export type Pose = {
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  rotate: number;
  opacity: number;
  inner: { scaleX: number; scaleY: number };
};

const base = SLOT_LARGE;

export function poseAt(r: Rect, extra: Partial<Pick<Pose, "rotate" | "opacity">> & { dy?: number } = {}): Pose {
  const sx = r.w / base.w;
  const sy = r.h / base.h;
  const k = Math.max(sx, sy);
  return {
    x: r.x + r.w / 2 - (base.x + base.w / 2),
    y: r.y + r.h / 2 - (base.y + base.h / 2) + (extra.dy ?? 0),
    scaleX: sx,
    scaleY: sy,
    rotate: extra.rotate ?? 0,
    opacity: extra.opacity ?? 1,
    inner: { scaleX: k / sx, scaleY: k / sy },
  };
}

export const POSES = {
  above: poseAt(SLOT_LARGE, { dy: -70, opacity: 0 }),
  // The list the "try it" panel opens on: C newest at the top, then B, then A.
  row0: poseAt(thumbRect(0)),
  row1: poseAt(thumbRect(1)),
  row2: poseAt(thumbRect(2)),
};

export const CARDS = [
  { id: "a", kind: 1, label: "Screenshot A" },
  { id: "b", kind: 2, label: "Screenshot B" },
  { id: "c", kind: 0, label: "Screenshot C" },
] as const;

// Scroll progress at which each screenshot lands in the tray: the five older ones in quick
// succession, then A, B and C. Eight in all, matching the demo's starting list.
export const ARRIVALS = [0.04, 0.07, 0.1, 0.13, 0.16, 0.22, 0.29, 0.36];

// The list rows top to bottom, with the ages the demo starts with.
export const ROWS = [
  { card: "c", kind: 0, when: "Just now" },
  { card: "b", kind: 2, when: "2 minutes ago" },
  { card: "a", kind: 1, when: "5 minutes ago" },
] as const;

export function toTransform(p: Pose) {
  return `translate(${p.x}px, ${p.y}px) rotate(${p.rotate}deg) scale(${p.scaleX}, ${p.scaleY})`;
}
