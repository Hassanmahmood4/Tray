/*
  Feature cards. `x`/`y` are the scattered centers as a percentage of the
  stage, `w` the card width in px at a 1440px-wide viewport, `aspect` the
  paper's width / height (the shot is center-cropped to it), `r` the tilt.
*/
export const FEATURES = [
  { title: "Private by default", body: "Stays on your Mac. No account, no cloud.", kind: 3, aspect: 0.8, w: 220, x: 13, y: 30, r: -5 },
  { title: "Undo everything", body: "Deleted by mistake? Bring it back.", kind: 2, aspect: 1.33, w: 270, x: 37, y: 22, r: 3 },
  { title: "Drag anywhere", body: "Into Slack, Figma, Mail or Finder.", kind: 5, aspect: 1, w: 230, x: 62, y: 27, r: -2 },
  { title: "Lives in your menu bar", body: "Never in the way, and fine alongside notch apps.", kind: 0, aspect: 1.6, w: 300, x: 86, y: 31, r: 6 },
  { title: "Light and dark", body: "Matches your Mac.", kind: 7, aspect: 1.78, w: 290, x: 16, y: 72, r: 4 },
  { title: "Launch at login", body: "Set it once.", kind: 4, aspect: 0.75, w: 200, x: 39, y: 73, r: -6 },
  { title: "Remembers 20", body: "Pin the ones that matter.", kind: 6, aspect: 1.2, w: 250, x: 62, y: 72, r: 2 },
  { title: "Works with Cmd+Shift+4", body: "Saved to your Desktop or sent to the clipboard, it lands in Tray.", kind: 1, aspect: 1.5, w: 270, x: 86, y: 74, r: -3 },
] as const;

export type Feature = (typeof FEATURES)[number];
