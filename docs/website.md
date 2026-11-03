# Tray website

The marketing site for Tray. The brief, design direction and motion rules are in
`CLAUDE.md`; design context is in `PRODUCT.md`. This file maps the code.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build; run before pushing
npm run lint
```

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, GSAP with ScrollTrigger
and `@gsap/react`, Framer Motion.

## Page sections

| Section | Entry | What it does |
|---|---|---|
| Header | `src/components/site-header.tsx` | Logo, GitHub link, Download button |
| Hero | `src/components/hero/` | MacBook with a looping capture: the menu bar icon drops, a row slides into the Tray list, and a paper copy falls into the desk tray |
| Story | `src/components/story/` | Pinned on desktop. Sticky-note captions; the clipboard loses a screenshot, then the Tray panel opens on a list and A, B and C slide in at the top |
| Try it | `src/components/try/` | The live panel at the end of the story: hover, copy, pin, drag out, swipe to delete, undo, scroll, Settings |
| Scatter | `src/components/scatter/` | Feature cards burst across the page on scroll, then sweep back into the tray; closing Download block |
| Footer | `src/components/footer/` | Halftone art (`public/footer-halftone.png`, made by `scripts/halftone_footer.py`), live shortcut keys |

## Loader

`src/components/page-loader.tsx`: on every full page load the Tray menu bar icon sits on
the aluminum page catching paper screenshots, then flies into the header logo as the hero
plays in. A tiny inline script at the top of `<body>` adds `tray-loading` to `<html>`
before anything paints; the loader itself is CSS (`.tray-loader` in `globals.css`). It
stays for two catches (about 1.8s), longer if the page is still loading, and a click or
key press skips it. If the JavaScript never runs, the script clears it after 6 seconds.
With reduced motion it is a plain fade.

## The Tray panel on the site

Every panel (hero laptop, story, Try it) is drawn from shared pieces in
`src/components/panel/`:

- `panel-theme.ts`: list geometry in points (`P`, `rowY`, `PANEL_MAX_H`), the menu
  material style (`material()`), spelled-out times (`relativeTime`) and the desktop slice
  size (`DESK`).
- `panel-parts.tsx`: the header and icons.
- `desk.tsx`: a piece of Mac desktop (wallpaper and menu bar) so the translucent material
  has something to pick up its color from.

Panel colors are CSS variables (`--tray-*`) in `src/app/globals.css`, switched by
`prefers-color-scheme`, so panels follow the visitor's light or dark setting.

The demo data lives in `src/components/try/use-tray-demo.ts`. It starts with eight
screenshots: C, B and A from the story plus five older ones that the story also draws, so
the hand-off from the story to the live panel lines up exactly.

## Motion

- GSAP owns anything driven by scroll (story pin and timeline, scatter, footer parallax,
  closing reveals). Framer Motion owns state and gestures (panel, rows, captions, hover).
  The two never animate the same element.
- Only `transform` and `opacity` are animated.
- The hero header and headline load in with CSS (`.enter`, `.enter-line` in
  `globals.css`), so they play before hydration.
- Reduced motion: GSAP timelines are set up in `gsap.matchMedia()` and skipped; Framer
  Motion swaps movement for fades. The story becomes a static sequence.

## Checking changes

The dev server can serve stale CSS after large edits. To check what visitors will see,
run `npm run build && npx next start` and look at both light and dark appearance.
