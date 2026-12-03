# SPEC: The one you lost

GOAL:    The viewer recognises the lost-screenshot moment, sees Tray keep every screenshot, and remembers "Download for Mac".
OUTPUT:  HyperFrames, 1920 x 1080, 30 fps
TIME:    33 s x 30 = 990 frames. No music bed (no catalog access); sound effects only, on visible actions.

LOOK:
- Two worlds, one take. World 1 is the Mac screen, full frame: the website's ink-blue wallpaper
  (linear 160deg #3a4fcc > #2a3fbf > #26306f > #24262a with three soft radial lights), macOS windows,
  the real Tray panel. World 2 is the desk: brushed aluminum #D7D9DC (1 px horizontal grain at 7% white /
  2.5% ink, one overhead light), the laptop, the space-gray tray (#3B3D40 family, the website's SVG).
- Ink #24262A for every headline. Highlighter #F4F05A only on sticky notes. Ink blue #2A3FBF only on the
  Download button. Paper #FFFFFF for screenshot sheets.
- Type: Archivo (variable, file in assets/fonts), headlines bold 700 at font-stretch 112%, sentence case.
  Sticky-note captions 44 px / 1.08. Claim headline 70 px / 1.04. Wordmark 132 px. Body 30 px regular, 100% width.
- Panel UI: the app's real geometry at 1.6 px per point: 544 px wide, 19 px padding, 102 px rows,
  115 x 77 px thumbnails, 13 pt (21 px) medium time, 11 pt (18 px) size, light menu material
  rgba(244,244,246,0.82) with blur 30 px, 0.5 pt double edge. Font: Inter as the stand-in for SF Pro.
- Shadows: windows 0 22 64 rgba(16,18,40,0.45); paper 0 2 3 rgba(36,38,42,0.18) + 0 16 28 -12 rgba(36,38,42,0.4);
  sticky notes 0 1 1 rgba(36,38,42,0.12) + 0 18 30 -14 rgba(36,38,42,0.45).

OBJECTS:
- The dashboard window with a bar chart (Thursday's bar is the odd one), the console window with one red
  error line, the bug-report draft with image slots, the menu bar, the Tray icon (the app's glyph),
  the Tray panel, a macOS arrow cursor and a screenshot crosshair, a square yellow sticky note.
- The laptop: black bezel lid, aluminum base slab. The tray: back wall, floor, lit front wall.
- Paper sheets: the same three screenshots printed on white, 4 px white border.

MOTION:
- Camera (power2.inOut), 0.6 to 0.8 s per move. Arrivals expo.out / power4.out. Exits power3.in, 40% shorter.
- UI: house spring stand-in, power3.out 0.25 s; panel opens 96% > 100% from the icon.
- Sticky notes: land with back.out(1.6) at 0.32 s from 1.12 scale; peel off upward, rotate -10, 0.26 s power3.in.
- Paper: slides out 0.35 s power2.in, lands with back.out(1.3) 0.3 s.

SHOTS (scene "desktop", 0 to 21 s):
- 0.0-3.0   Crosshair drags across the chart, flash at 0.95 (shutter). Note: "Copy the chart".
- 3.0-5.0   Crosshair to the console, drags across the red error, flash at 3.95 (shutter). Note: "Copy the error".
- 5.0-6.6   Arrow clicks into the draft (click), paste at 6.0: only the error lands (pop).
- 6.6-9.6   Push in on the draft, one image and an empty slot. Note: "Your clipboard only remembers one".
- 9.6-11.6  Pull back, push to the menu bar; the Tray icon drops in and settles. Note: "Tray keeps them all".
- 11.6-13.0 Arrow clicks the icon (click), the panel opens; the camera frames the panel: the error and the chart are both there.
- 13.0-16.2 Arrow grabs the chart row and drags it into the draft (pop on drop). The row stays. Note: "Drag it where you need it".
- 16.2-19.6 Swipe the oldest row away (swoosh), "Screenshot deleted / Undo", click Undo (click), it returns. Note: "Deleted one? Bring it back".
- 19.6-21.0 Camera back to the full screen, cursor leaves. Final frame is the still the next scene starts from.
SHOTS (scene "desk", 21 to 33 s):
- 0.0-1.6   Pull back out of the screen onto the desk: the laptop and the tray (swoosh).
- 1.8-3.8   Three paper sheets slide out of the laptop and drop into the tray (paper plop on each landing).
- 3.6-7.2   Claim on the left: "Your screenshots, stacked and waiting." per word, held dead still.
- 7.2-8.0   Claim leaves word by word.
- 8.0-12.0  A yellow sticky note drops onto the stack (the app icon, performed), the wordmark wipes in,
            "Download for Mac" and "Free for macOS 14 or later" land; hold 2.8 s.

BANNED: dark void ground, glow, particles, gradients other than the wallpaper, glass cards, fade-and-slide-up on
everything, three cards in a row, docked logo, the Apple logo, invented Tray features, words "seamless",
"unlock", "effortless", arrows on buttons, ALL-CAPS labels, accenting one word of a headline.

QA: 0.5 (frame 0 is a poster: desktop + crosshair), 0.96 flash, 6.2 one image pasted, 8.0 punch-in reads,
10.8 icon in menu bar, 12.6 panel readable, 14.4 drag mid-flight, 17.2 undo bar, 20.9 = 21.0 seam,
22.0 pull back, 24.2 papers in tray, 26.0 claim, 31.5 end card.
