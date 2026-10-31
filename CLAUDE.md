# Tray website

The marketing site for Tray, a macOS menu bar app that keeps a stack of recent screenshots so a new screenshot no longer overwrites the previous one on the clipboard. The app itself is specified in `Tray/CLAUDE.md`.

A small, single-page site: a hero, a scroll-driven story, a feature scatter, and a footer. It should feel like one crafted object, not a template.

## How to work on this project

- Build one feature at a time, in the order under "Build order". Finish and check each step before starting the next.
- Make targeted edits to existing code instead of rewriting files.
- No emojis in code comments, UI copy or docs.
- Ask before adding any dependency not listed under "Stack".
- References: `references/hero-reference.png` (layout mood for the hero) and `references/footer-reference.png` (halftone footer mood). Take the ideas, not their typography.

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS.
- Animation: GSAP with ScrollTrigger, plus Framer Motion. Each owns different jobs (see "Animation ownership").
- `@gsap/react` for the `useGSAP` hook.
- Hosted on Vercel. The Download button links to the latest notarized `.dmg` on GitHub Releases.

## Design direction: "Desk tray"

The site is built around the real-world object Tray is named after: a desk tray on a brushed-aluminum surface, with paper screenshots and sticky notes. Real-world objects appear only where they carry meaning. One memorable moment (the hero), everything else quiet and disciplined.

## Color tokens

| Name | Hex | Use |
|---|---|---|
| Aluminum | `#D7D9DC` | Page surface |
| Space gray | `#3B3D40` | The tray, footer halftone ink, secondary text |
| Ink | `#24262A` | Headlines and body text |
| Highlighter | `#F4F05A` | Sticky notes only. Never buttons or text highlights |
| Ink blue | `#2A3FBF` | The single action color: Download button, links |
| Paper | `#FFFFFF` / `#F7F7F8` | Paper screenshot cards |

Check text contrast (4.5:1 minimum) whenever text sits on Aluminum or Highlighter.

## Typography

- One family: Archivo (Google Fonts, via `next/font`), using its width axis. Headlines bold and wide (about `font-stretch: 112%`), body regular at normal width.
- Sentence case everywhere.
- Avoid these generated-site tells: accenting one word in a headline (italic, bold or color), ALL-CAPS tracked labels or eyebrows, monospace for decorative labels, meta strings joined with middle dots, arrows appended to button text, numbered section markers.

## Page structure

### 1. Hero
- Headline: "Your screenshots, stacked and waiting." Subline in plain words about what Tray does. Download for Mac button.
- A MacBook frame (CSS or SVG) sits on the aluminum surface like a product on a desk.
- Inside the screen: an AI-generated, slow, seamless background loop (Higgsfield or similar, 10–15s, calm colors, no UI in it). On top of it, the menu bar, Tray icon and panel, built in code so the UI stays sharp.
- A space-gray tray rests in front of the laptop. As each screenshot is taken on screen, a paper copy slides out and drops into the physical tray. This is the site's one signature moment.
- Video specs: muted autoplay loop, `playsInline`, MP4 (H.264) plus WebM, under about 4MB, with a poster image.

### 2. Story (scroll-driven)
- The Tray panel is pinned while the user scrolls. Captions are written on sticky notes that peel off and swap:
  - "Your clipboard only remembers one." (screenshot A lands, B replaces it, A crumbles)
  - "Tray keeps them all." (A, B and C stack in the panel)
  - Capture, collect, use (three short steps light up in turn)
  - "Go ahead, try it." The pin releases and the panel becomes interactive: hover, copy, drag, swipe to delete, undo. Use fake placeholder screenshots.

### 3. Scatter (features)
- A neat stack of paper screenshot cards bursts outward on scroll and scatters across the aluminum surface, each card tilted between about -6 and +6 degrees.
- Cards have different sizes and aspect ratios, like real screenshots. Each has one highlighter sticky note carrying one feature:
  - Private by default: stays on your Mac, no account, no cloud.
  - Undo everything: deleted by mistake? Bring it back.
  - Drag anywhere: into Slack, Figma, Mail, Finder.
  - Lives in your menu bar: never in the way, works alongside notch apps.
  - Light and dark: matches your Mac.
  - Launch at login: set it once.
  - Remembers 20: pin the ones that matter.
  - Works with Cmd+Shift+4: set screenshots to Clipboard, or use Cmd+Ctrl+Shift+4.
- Hover: a card straightens, lifts and comes to the front. After the scatter, cards can be dragged (desktop only).
- End of section: the cards sweep back into a stack and slide into the tray, then the closing Download block appears with the requirements (macOS 14 or later, free, on-device only).

### 4. Footer
- A halftone illustration in space gray across the bottom edge: a landscape whose hills are piles of paper screenshots and trays, with a few cards drifting down. Pre-render it as an SVG or PNG. Only a subtle parallax on scroll.
- Left: Tray logo, one-line description, "Built in Islamabad by Hassan Mahmood" linking to hassanmahmood.vercel.app.
- Right: short link lists for Product (Download, GitHub, Changelog) and Legal (Privacy).
- A live key-cap display of the shortcut (Cmd Ctrl Shift 4). If the visitor presses that combination on the page, the keys light up.
- Small print: copyright line, and "macOS is a trademark of Apple Inc. Tray is not affiliated with Apple."

## Animation ownership

GSAP handles anything driven by scroll position. Framer Motion handles anything driven by state or by the visitor's gestures.

| Part | Library | What it does |
|---|---|---|
| Hero Tray UI | Framer Motion | Screenshot arriving as a new list row (`layout`), icon drop-and-settle, panel open |
| Hero paper drop | Framer Motion | Paper slides out of the laptop and lands in the tray, looped in sync with the UI |
| Story section | GSAP ScrollTrigger | Pin the panel, scrub the problem, fix and how-it-works timeline, release the pin at "try it" |
| Sticky-note captions | Framer Motion | Peel and swap (`AnimatePresence`), driven by the current story step that GSAP reports |
| "Try it" panel | Framer Motion | Hover, copy feedback, drag out, swipe to delete, undo |
| Scatter burst and sweep back | GSAP ScrollTrigger | One scrubbed timeline: each card's path, rotation and stagger out, then back into the tray |
| Scattered card hover and drag | Framer Motion | Straighten, lift, bring to front, drag (desktop only) |
| Footer parallax | GSAP ScrollTrigger | Subtle layer offset on the halftone art |

### Rules for using both libraries
- Never let both libraries animate the same element. For scatter cards, GSAP moves an outer wrapper along its scroll path, and an inner `motion.div` handles hover and drag.
- GSAP passes state to React through callbacks (for example `onUpdate` setting the current story step), and Framer Motion reacts to that state. GSAP never animates Motion-managed elements.
- In React, create all GSAP animations inside `useGSAP` with a `scope` ref so ScrollTriggers are cleaned up on unmount and hot reload.
- Register ScrollTrigger once. Import only GSAP core and ScrollTrigger.
- Scrubbed timelines use `ease: "none"`; give `scrub` a small value (about 0.5–1) for a smooth catch-up.
- Animate only `transform` and `opacity`.
- Call `ScrollTrigger.refresh()` after fonts and the hero video load, so pin positions are correct.

## Motion rules

- Motion only answers scrolling or the visitor's actions. No fade-and-slide-up entrances on every section, no hover effects on every element.
- Framer Motion springs: `type: "spring", stiffness: 300, damping: 30` as the house default; keep UI animations under 0.4s.
- Reduced motion: use `gsap.matchMedia()` with `(prefers-reduced-motion: reduce)` to skip pinning and scrubbing and show final states (cards already scattered, captions static), and `useReducedMotion()` on the Framer Motion side to swap movement for simple fades.

## Mobile

- The story section becomes a short vertical sequence instead of a pinned scroll (set this up in the same `gsap.matchMedia()` block).
- The scatter becomes a vertical, slightly overlapping stack that fans out as you scroll. Dragging is desktop-only.
- Every section must work at 375px wide.

## Copy rules

- Plain, specific words about what Tray does. No filler such as "seamless", "unlock" or "effortless".
- Buttons say exactly what happens: "Download for Mac".

## Build order (one feature at a time)

1. Project setup: Next.js, Tailwind, Archivo via `next/font`, color tokens, base layout. Install GSAP, `@gsap/react` and Framer Motion.
2. Hero layout with the MacBook frame and a static screen.
3. Hero animation: Framer Motion UI, the background loop, the paper drop into the tray.
4. Story section: GSAP pin and scrubbed timeline, then the Framer Motion sticky-note captions.
5. Interactive "try it" panel (Framer Motion).
6. Scatter section: GSAP burst and sweep-back timeline, Framer Motion hover and drag on inner cards, closing Download block.
7. Footer: halftone art, GSAP parallax, live shortcut keys.
8. Mobile pass, reduced-motion pass, accessibility pass (focus states, alt text, contrast).
