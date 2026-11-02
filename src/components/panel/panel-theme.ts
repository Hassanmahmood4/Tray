import type { CSSProperties } from "react";

/*
  The Tray panel's look: a native macOS menu. The panel uses the system menu
  material, a translucent sheet that takes its color from the desktop behind
  it, with the thin double edge macOS draws around menus (dark outside, a light
  hairline inside). It follows the system appearance; the colors are CSS
  variables in globals.css, switched by prefers-color-scheme.
  Layout: a list, from the app design (Tray/design/source/ListOption.dc.html).
*/
const v = (name: string) => `var(--tray-${name})`;

export const T = {
  panelBg: v("panel"),
  text: v("text"),
  sub: v("sub"),
  border: v("thumb-edge"),
  rowHover: v("row-hover"),
  btnBg: v("btn"),
  btnHover: v("btn-hover"),
  fillBg: v("fill"),
  tileBg: v("tile"),
  track: v("track"),
  danger: v("danger"),
  link: "#0A84FF",
  font: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", system-ui, sans-serif',
  blur: "blur(30px) saturate(1.8)",
  edge: v("edge"),
};

// The menu material. `px` converts points to CSS lengths (the hero scales with the laptop).
export function material(px: (n: number) => string = (n) => `${n}px`): CSSProperties {
  return {
    background: T.panelBg,
    backdropFilter: T.blur,
    WebkitBackdropFilter: T.blur,
    boxShadow: `0 0 0 ${px(0.5)} ${v("edge-outer")}, inset 0 0 0 ${px(0.5)} ${v("edge-inner")}, 0 ${px(18)} ${px(44)} ${v("drop")}`,
    colorScheme: "light dark",
  };
}

/*
  Panel geometry in points (CSS px at 1x), from the list design: 340pt wide,
  12pt padding, a 32pt header, then 64pt rows 4pt apart with a 72 x 48 thumbnail.
*/
export const P = {
  w: 340,
  pad: 12,
  radius: 12,
  headerH: 32,
  rowH: 64,
  rowGap: 4,
  rowRadius: 8,
  thumbW: 72,
  thumbH: 48,
  thumbInset: 8,
  thumbRadius: 5,
  // Rows visible before the list scrolls; the half row hints that there is more.
  maxRows: 5,
  listMaxH: 5.5 * 64 + 5 * 4 + 4,
};

export const LIST_Y = P.pad + P.headerH + P.rowGap;
export const rowY = (i: number) => LIST_Y + i * (P.rowH + P.rowGap);
// The list scrolls once it reaches listMaxH, so this is the tallest the panel gets.
export const PANEL_MAX_H = P.pad + P.headerH + P.listMaxH + P.pad;
export const panelHeight = (rows: number) => LIST_Y + rows * (P.rowH + P.rowGap) - P.rowGap + P.pad;

// "Just now", "3 minutes ago", "1 hour ago": spelled out, as macOS does in lists.
export function relativeTime(takenAt: number, now: number) {
  const m = Math.floor((now - takenAt) / 60_000);
  if (m < 1) return "Just now";
  if (m < 60) return m === 1 ? "1 minute ago" : `${m} minutes ago`;
  const h = Math.floor(m / 60);
  return h === 1 ? "1 hour ago" : `${h} hours ago`;
}

/*
  A slice of Mac desktop that the story and "try it" panels sit on, so the
  menu material has a wallpaper to pick up its color from, as it does on a real Mac.
*/
export const DESK = { w: 372, h: 520, menuH: 28, panelX: 16, panelY: 34, iconX: 168 };
