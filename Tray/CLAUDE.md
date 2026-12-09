# Tray

Tray is a native macOS menu bar app that keeps a stack of recent screenshots, so taking a new screenshot no longer overwrites the previous one on the clipboard. The project also includes a marketing website (to be designed later).

## The problem

When a user takes a screenshot to the clipboard (Cmd+Ctrl+Shift+4, or Cmd+Shift+4 with the save location set to Clipboard), each new screenshot replaces the previous one. Anything not pasted yet is lost. Tray catches every screenshot and keeps it in a stack the user can open from the menu bar.

## How to work on this project

- Build one feature at a time, in the order under "Build order". Finish, run and confirm each step before starting the next.
- Make targeted edits to existing code instead of rewriting files.
- No emojis in code comments, UI copy, README or docs.
- Ask before adding a third-party dependency. Prefer Apple frameworks.

## Tech stack

- Language: Swift (latest stable), SwiftUI for views, AppKit where SwiftUI falls short (status item, panel window, drag sources).
- Minimum target: macOS 14 (Sonoma).
- App type: menu bar only. `LSUIElement = YES` (no Dock icon, no main window).
- Launch at login: `SMAppService.mainApp`.
- Storage: `~/Library/Application Support/Tray/` with one PNG per screenshot plus a small JSON index (id, file name, created date, pixel size, pinned flag).
- Distribution: direct download first (notarized). Keep the code compatible with the App Sandbox so a Mac App Store build stays possible later.

## Product decisions (settled)

### Where Tray lives
- A menu bar icon (`NSStatusItem`). Not in or near the notch, and not a floating desktop widget. This avoids conflicts with notch apps and with other menu bar icons.
- The icon is a small monochrome template image (a tray or stacked-cards glyph) so it adapts to light and dark menu bars.
- Left-click toggles the panel. Right-click shows a menu: Settings, Clear All, Quit.

### The panel
- A custom borderless `NSPanel` (non-activating, does not steal focus) positioned directly under the status item. Do not use a plain `NSMenu`; `MenuBarExtra(.window)` is acceptable only if it supports everything below.
- Closes on: clicking the icon again, clicking outside, or pressing Esc.
- Width 340pt. Background: the system menu material, so it looks like a built-in macOS menu, not a web-style card. Use `NSVisualEffectView` with `.menu` material, `.behindWindow` blending and `.followsWindowActiveState`, or `.background(.regularMaterial)` / the menu-style glass on macOS 26. It is translucent and takes its color from the desktop behind it. About 12pt corner radius with the menu's double edge: a 0.5pt dark outer line and a 0.5pt light inner hairline. No custom tint; it follows light and dark appearance automatically.
- Keep it native and minimal: system font (SF Pro), no dividers, small rounded-rect buttons (6pt corners) rather than capsules, rows that highlight like menu items.

### Layout (top to bottom)
1. Header: "Tray" title (14pt semibold), a muted count ("8 screenshots", 12pt), then a small "Clear" button and the settings gear on the right.
2. A list, one row per screenshot, newest first. Each row is 64pt tall with 8pt padding and 8pt corners: a 72 x 48pt center-cropped thumbnail (5pt corners, hairline edge), then two lines of text: when it was taken, spelled out ("Just now", "3 minutes ago", "1 hour ago", "Yesterday"), 13pt medium; and the pixel size ("1440 × 900"), 11pt secondary. A pinned row shows a small pin after the time.
3. The list scrolls (an `NSScrollView` / SwiftUI `ScrollView` with overlay scrollers). The panel is about five and a half rows tall, so the cut-off row shows there is more; there is no "Show all" link. Up and Down on a focused row scroll it into view, and a new capture scrolls back to the top.
4. After a delete, an Undo row appears at the bottom of the panel.

### Interactions
- Hover a row: it highlights like a menu item and shows small buttons on its right: Pin, Copy and Delete. Up and Down move between rows; Delete removes, P pins, Cmd+C copies.
- Click Copy: puts the image back on the clipboard. The copy icon briefly becomes a checkmark.
- Click a row (or press Space on a focused row): opens a large preview of the screenshot in its own window beside the panel, on the side with more room, level with the row, at the screenshot's own size or up to about 60% of the screen. The row stays highlighted while its preview is open.
  - Closes on: clicking the preview, clicking the same row again, Space, or Esc (the first Esc closes only the preview; the next closes the panel). It also closes when the panel closes or the screenshot is deleted.
  - Clicking another row, or Up and Down, switches the preview to that screenshot in place.
  - Dragging the preview shares the image like dragging a row.
- Drag a row out of the panel into any app (Slack, Figma, Mail, Finder): shares the image as a file or image. Dragging never deletes: wherever the drop lands, the screenshot stays in Tray and no Undo bar appears.
- Delete, two ways (plus Delete or Backspace on a focused row):
  - Swipe a row sideways inside the panel (primary gesture).
  - The hover Delete button.
- After any delete, show a "Screenshot deleted · Undo" bar at the bottom of the panel for about 5 seconds. Cmd+Z also undoes.
- If the deleted screenshot is the one currently on the clipboard, clear the clipboard too.

### Defaults
- Keep the last 20 screenshots; the oldest drops off automatically. Pinned screenshots are never removed automatically.
- Screenshots persist across app restarts.
- Auto-cleanup setting: clear screenshots older than 1 day, 1 week, or never (default: never).
- Launch at login: on by default, toggle in Settings.
- Menu bar icon shows no count badge; it animates instead (see Animations).

## Screenshot detection

### Clipboard watching (core feature)
- macOS has no clipboard-change notification. Poll `NSPasteboard.general.changeCount` on a timer (about every 0.3–0.5s, with tolerance set to save energy).
- When the count changes and the pasteboard holds image data (`.png` or `.tiff`), save it as a new Tray item.
- When Tray itself writes to the clipboard (Copy action), also write a private marker type (for example `com.tray.internal`) so the watcher ignores Tray's own writes and does not create duplicates.
- For each item, store the `changeCount` at capture time. On delete, if the current `changeCount` still matches, call `clearContents()`.

### Saved screenshot files (decided: in v1)
Screenshots that macOS saves as files (Cmd+Shift+3, Cmd+Shift+4 with the default save location) are caught too, with a live `NSMetadataQuery` for `kMDItemIsScreenCapture == 1` that only looks at captures made after launch. Tray copies the image (as PNG) into its own storage and leaves the original file where macOS saved it. A screenshot that arrives both from the clipboard and as a file within 5 seconds, with the same pixel size, is kept once.

### Non-screenshot images (decided: keep them)
The clipboard watcher keeps every copied image, not only screenshots. macOS offers no reliable way to tell a screenshot apart on the clipboard, and keeping copied images is useful.

## Animations

All animations use springs, not linear timing, and stay under 0.4s. House spring: `.spring(response: 0.3, dampingFraction: 0.8)`. Respect "Reduce Motion" by replacing movement with simple fades.

- Menu bar icon, screenshot caught: small drop-and-settle (moves down about 2pt and springs back), about 0.3s.
- Panel open: fade in and scale from 96% to 100%, anchored at the icon, about 0.25s. Contents fade up 4–6pt, staggered about 20ms per card.
- Panel close: faster than open, about 0.15s, fade out with a slight scale down.
- New screenshot while the panel is open (the signature animation): a new row slides in at the top and the rest move down one row. Its thumbnail carries a blue ring for about 2s.
- Hover: lift plus fade-in of the Copy and Delete buttons.
- Copy: checkmark replaces the copy icon for about 1s, and the card does a soft pulse (scale 0.97 and back).
- Drag start: the system drag image (the thumbnail) follows the pointer; the row stays in place, faded, with a faint outline. When the drag ends, wherever it lands, the row returns to full strength.
- Swipe delete: the card follows the pointer and fades; past the threshold it flies off, and the remaining cards close the gap with a spring.
- Undo bar: slides up from the bottom; on undo the card springs back into its place.
- Preview: opens out of the row's thumbnail with a genie effect, like a window leaving the Dock, about 0.36s, and goes back into it on close, about 0.28s. Built with Core Animation (the image is split into columns, each mapped onto a quadrilateral along the genie curve), since there is no public genie API. If the row is scrolled out of view, or with Reduce Motion, it fades instead.
- Clear All: cards fade out in sequence from last to first, about 30ms apart.
- Empty state: outline tray icon with "Nothing here yet" and "Take a screenshot and it lands here.", the icon bobs once when the panel opens.

Polish the new-screenshot handoff and the swipe delete first; they matter most for the website demo.

## Build order (one feature at a time)

1. Project setup: menu bar-only app (`LSUIElement`), status item with the template icon, right-click menu with Quit.
2. Clipboard watcher: poll `changeCount`, detect images, log captures. Include the private marker type to ignore Tray's own writes.
3. Storage: save PNGs and the JSON index in Application Support, load on launch, enforce the 20-item limit.
4. Panel window: custom `NSPanel` under the status item, open and close behavior (icon click, outside click, Esc), menu material background.
5. Panel layout: header, the screenshot list, Undo row, empty state.
6. Copy action and hover buttons.
7. Drag out to other apps.
8. Delete: hover button, swipe, clipboard clearing, Undo bar and Cmd+Z.
9. Animations from the list above.
10. Settings: history limit, auto-cleanup, launch at login, clear all, pinning.
11. Accessibility pass: VoiceOver labels on icon-only buttons, keyboard navigation in the panel, Reduce Motion.

## Out of scope for v1

- Annotation or editing of screenshots.
- OCR or search.
- iCloud sync.
- A notch-based UI.

## Marketing website

A small, single-page site: a hero, a scroll-driven story, a feature scatter, and a footer. It should feel like one crafted object, not a template.

### Stack
- Next.js (App Router) + TypeScript + Tailwind CSS + Framer Motion.
- Hosted on Vercel. The Download button links to the latest notarized `.dmg` on GitHub Releases.
- Keep it in its own folder (for example `website/`), separate from the Xcode project.

### Design direction: "Desk tray"
The site is built around the real-world object Tray is named after: a desk tray on a brushed-aluminum surface, with paper screenshots and sticky notes. Real-world objects appear only where they carry meaning. One memorable moment (the hero), everything else quiet and disciplined.

### Color tokens
| Name | Hex | Use |
|---|---|---|
| Aluminum | `#D7D9DC` | Page surface |
| Space gray | `#3B3D40` | The tray, footer halftone ink, secondary text |
| Ink | `#24262A` | Headlines and body text |
| Highlighter | `#F4F05A` | Sticky notes only. Never buttons or text highlights |
| Ink blue | `#2A3FBF` | The single action color: Download button, links |
| Paper | `#FFFFFF` / `#F7F7F8` | Paper screenshot cards |

Check text contrast (4.5:1 minimum) whenever text sits on Aluminum or Highlighter.

### Typography
- One family: Archivo (Google Fonts), using its width axis. Headlines bold and wide (about `font-stretch: 112%`), body regular at normal width.
- Sentence case everywhere.
- Avoid these generated-site tells: accenting one word in a headline (italic, bold or color), ALL-CAPS tracked labels or eyebrows, monospace for decorative labels, meta strings joined with middle dots, arrows appended to button text, numbered section markers.

### Page structure
1. Hero
   - Headline: "Your screenshots, stacked and waiting." Subline in plain words about what Tray does. Download for Mac button.
   - A MacBook frame (CSS or SVG) sits on the aluminum surface like a product on a desk.
   - Inside the screen: an AI-generated, slow, seamless background loop (Higgsfield or similar, 10–15s, calm colors, no UI in it). On top of it, the menu bar, Tray icon and panel built in Framer Motion so the UI stays sharp.
   - A space-gray tray rests in front of the laptop. As each screenshot is taken on screen, a paper copy slides out and drops into the physical tray. This is the site's one signature moment.
   - Video specs: muted autoplay loop, `playsInline`, MP4 (H.264) plus WebM, under about 4MB, with a poster image.
2. Story (scroll-driven)
   - The Tray panel is pinned while the user scrolls. Captions are written on sticky notes that peel off and swap:
     - "Your clipboard only remembers one." (screenshot A lands, B replaces it, A crumbles)
     - "Tray keeps them all." (A, B and C stack in the panel)
     - Capture, collect, use (three short steps light up in turn)
     - "Go ahead, try it." The animation ends and the panel becomes interactive: hover, copy, drag, swipe to delete, undo. Use fake placeholder screenshots.
3. Scatter (features)
   - A neat stack of paper screenshot cards bursts outward on scroll and scatters across the aluminum surface, each card tilted between about -6 and +6 degrees.
   - Cards have different sizes and aspect ratios, like real screenshots. Each has one highlighter sticky note carrying one feature:
     - Private by default: stays on your Mac, no account, no cloud.
     - Undo everything: deleted by mistake? Bring it back.
     - Drag anywhere: into Slack, Figma, Mail, Finder.
     - Lives in your menu bar: never in the way, works alongside notch apps.
     - Light and dark: matches your Mac.
     - Launch at login: set it once.
     - Remembers 20: pin the ones that matter.
     - Works with Cmd+Shift+4: saved to the Desktop or sent to the clipboard, it lands in Tray.
   - Hover: a card straightens, lifts and comes to the front. After the scatter, cards can be dragged (desktop only).
   - End of section: the cards sweep back into a stack and slide into the tray, then the closing Download block appears with the requirements (macOS 14 or later, free, on-device only).
4. Footer
   - A halftone illustration in space gray across the bottom edge: a landscape whose hills are piles of paper screenshots and trays, with a few cards drifting down. Pre-render it as an SVG or PNG. Allow only a subtle parallax on scroll.
   - Left: Tray logo and a one-line description.
   - Right: short link lists for Product (Download, GitHub, Changelog) and Legal (Privacy).
   - A live key-cap display of the shortcut (Cmd Ctrl Shift 4). If the visitor presses that combination on the page, the keys light up.
   - Small print: copyright line, and "macOS is a trademark of Apple Inc. Tray is not affiliated with Apple."

### Motion rules
- Motion only answers scrolling or the visitor's actions. No fade-and-slide-up entrances on every section, no hover effects on every element.
- Animate only `transform` and `opacity`. Use Framer Motion `useScroll` and `useTransform` for the scroll-driven parts.
- Respect `prefers-reduced-motion`: show final states (cards already scattered, captions static) with simple fades.

### Mobile
- The story section becomes a short vertical sequence instead of a pinned scroll.
- The scatter becomes a vertical, slightly overlapping stack that fans out as you scroll. Dragging is desktop-only.
- Every section must work at 375px wide.

### Copy rules
- Plain, specific words about what Tray does. No filler such as "seamless", "unlock" or "effortless".
- Buttons say exactly what happens: "Download for Mac".

### Website build order (one feature at a time)
1. Project setup, fonts, color tokens, base layout.
2. Hero layout with the MacBook frame and a static screen.
3. Hero animation: Framer Motion UI, the background loop, the paper drop into the tray.
4. Story section with pinned scroll and sticky-note captions.
5. Interactive "try it" panel.
6. Scatter section and its closing Download block.
7. Footer, halftone art, live shortcut keys.
8. Mobile pass, reduced-motion pass, accessibility pass (focus states, alt text, contrast).
