/*
  The story: one clipboard slot that keeps losing screenshots, then Tray
  keeping all of them. Positions are percentages of the stage so it scales.
  Each tile has two layers:
  - a track the size of the stage, moved with xPercent / yPercent (percent of the stage),
  - the tile, centered in the stage, which scales and fades.
*/

export const CAPTIONS = ["Your clipboard only remembers one.", "Tray keeps them all.", "Use any of them, any time."] as const;
export const LABELS = ["Clipboard", "Tray", "Tray"] as const;

// One line under each caption saying what is happening in that step.
export const BODIES = [
  "Take a screenshot, then another. Each new one overwrites the last, and the earlier ones are gone for good.",
  "Tray catches every screenshot the moment you take it and keeps them in your menu bar, newest on top.",
  "Copy any of them again, or drag one straight into Slack, Mail or Figma. It stays in Tray after you use it.",
] as const;

export const STAGE_ASPECT = 760 / 500;
// Tile width at full size, in % of the stage. Every tile is 5:3 and center-crops its screenshot.
export const TILE_W = 58;
export const TILE_ASPECT = 5 / 3;

export type TileId = "a" | "b" | "c";
// Code editor, photo, chart (kinds from hero/fake-shots), in the order they are taken.
export const TILES: { id: TileId; kind: number; age: string }[] = [
  { id: "a", kind: 0, age: "5 minutes ago" },
  { id: "b", kind: 7, age: "2 minutes ago" },
  { id: "c", kind: 1, age: "Just now" },
];

// x, y: track offset in % of the stage; scale; replaced: shown as a faint outline instead of the screenshot.
export type Pose = { x: number; y: number; scale: number; opacity: number; replaced: boolean };
const pose = (x: number, y: number, scale: number, replaced = false, opacity = 1): Pose => ({ x, y, scale, opacity, replaced });

export const POSES = {
  enter: pose(0, 12, 0.98, false, 0),
  slot: pose(0, 0, 1),
  // Dropped back behind the next one, as an outline.
  replaced: { a: pose(3, 6, 0.96, true), b: pose(1.5, 3, 0.98, true), c: pose(0, 0, 1) } as Record<TileId, Pose>,
  // A pushed further back once B is replaced too.
  pushed: pose(4.5, 9, 0.96, true),
  // A neat offset stack, newest in front.
  stack: { a: pose(4, -6, 0.72), b: pose(2, 0, 0.72), c: pose(0, 6, 0.72) } as Record<TileId, Pose>,
  // A row, oldest on the left.
  fan: { a: pose(-33, 4, 0.44), b: pose(0, 4, 0.44), c: pose(33, 4, 0.44) } as Record<TileId, Pose>,
};

// The code screenshot lifts out of the row, as if dragged into an app.
export const LIFT = { y: -3, scale: 0.47 };
