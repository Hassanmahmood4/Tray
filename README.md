# Tray website

Marketing site for Tray, a macOS menu bar app that keeps a stack of recent screenshots.

This repository holds the site's source code (`src/`), along with its specs, design files and documentation.

- Spec: `CLAUDE.md` (website) and `Tray/CLAUDE.md` (app)
- Design context: `PRODUCT.md`
- Docs: `docs/website.md` (how the site is built) and `docs/app-design.md` (the app panel)
- Stack: Next.js (App Router), TypeScript, Tailwind CSS, GSAP ScrollTrigger, Framer Motion

## Running locally

```sh
npm install
npm run dev
```

The site runs at http://localhost:3000. `npm run build` makes a production build and `npm run lint` checks the code.

The footer art in `public/footer-halftone.png` is pre-rendered. To regenerate it:

```sh
python3 scripts/halftone_footer.py public/footer-halftone.png
```
