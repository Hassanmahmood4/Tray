# Tray app design

How the Tray panel looks and behaves. The full spec, including detection, storage and
build order, is in `Tray/CLAUDE.md`; the design canvas sources are in `Tray/design/`.

## The panel

- A borderless, non-activating `NSPanel` directly under the menu bar icon. It closes on
  a second click of the icon, a click outside, or Esc.
- 340pt wide, built on the system menu material so it reads as part of macOS: translucent,
  tinted by the desktop behind it, about 12pt corners, a 0.5pt dark outer edge and a 0.5pt
  light inner hairline. It follows light and dark appearance with no custom tint.
- System font, small rounded-rect buttons (6pt corners), no dividers.

## Layout

Chosen layout: `Tray/design/previews/ListOption.png`.

1. Header: "Tray", a muted count ("8 screenshots"), a Clear button and the settings gear.
2. A list, newest first. Each 64pt row has a 72 x 48pt center-cropped thumbnail, the time
   spelled out ("Just now", "3 minutes ago") and the pixel size ("1440 × 900").
   Pinned rows show a small pin after the time.
3. The list scrolls. The panel is about five and a half rows tall so the cut-off row shows
   there is more. There is no "Show all" link.
4. After a delete, an Undo row appears at the bottom for about 5 seconds.

## Interactions

| Action | Result |
|---|---|
| Hover or focus a row | Row highlights like a menu item; Pin, Copy and Delete appear on the right |
| Copy (button or Cmd+C) | Image goes back on the clipboard; the icon turns into a checkmark for 1s |
| Drag a row out | The system drag image follows the pointer; drop into any app to share the file. The screenshot stays in Tray wherever the drop lands; dragging never deletes |
| Swipe sideways | Row follows and fades; past the threshold it flies off and is deleted |
| Delete or Backspace | Deletes the focused row |
| P | Pins or unpins the focused row |
| Up and Down | Move between rows, scrolling them into view |
| Cmd+Z | Undo while the Undo row is showing |

## Settings

Opened from the gear, shown in place of the list; Back or Esc returns.

- Keep the last 10, 20 or 50 screenshots (default 20). Pinned ones never drop off.
- Remove old screenshots: never, after 1 day, or after 1 week (default never).
- Launch at login (default on).
- Unpin All and Clear All. Clear All keeps pinned screenshots.

## Motion

House spring: `.spring(response: 0.3, dampingFraction: 0.8)`, everything under 0.4s.
With Reduce Motion, movement becomes a simple fade.

- Menu bar icon: drops about 2pt and settles each time a screenshot is caught.
- Panel open: fade and scale from 96% at the icon; contents rise 5pt, 20ms apart. Close is
  quicker, about 0.15s.
- New screenshot: a row slides in at the top, the rest move down, and the thumbnail
  carries a blue ring for about 2 seconds. The list scrolls back to the top.
- Clear All: rows fade out from last to first, 30ms apart.
