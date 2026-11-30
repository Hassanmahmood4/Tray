# Tray

A Mac menu bar app that keeps your recent screenshots, so a new one never replaces the last one on your clipboard.

![Tray: your screenshots, stacked and waiting](src/app/opengraph-image.png)

**[Download Tray for Mac](https://github.com/Hassanmahmood4/Tray/releases/latest/download/Tray.dmg)** | [Website](https://tray-amber.vercel.app/) | [All releases](https://github.com/Hassanmahmood4/Tray/releases)

Free. Requires macOS 14 or later. Runs on Apple Silicon and Intel Macs.

## What it does

When you take a screenshot to the clipboard, each new one replaces the last. Tray catches every screenshot and keeps it in a list under its menu bar icon.

- Catches screenshots sent to the clipboard (Cmd+Ctrl+Shift+4) and screenshots saved as files (Cmd+Shift+3, Cmd+Shift+4).
- Keeps your last 20 (or 10 or 50). Pin the ones you want to keep.
- Copy any screenshot back to the clipboard, or drag it into Slack, Figma, Mail or Finder.
- Delete with a two-finger swipe, the Delete key or the hover button, then Undo for 5 seconds.
- Optional cleanup after 1 day or 1 week, and launch at login.
- Everything stays on your Mac: no account, no cloud, no analytics. See the [privacy page](https://tray-amber.vercel.app/privacy).

## Install

1. Download `Tray.dmg` and open it.
2. Drag Tray into Applications.
3. Open Tray from Applications. It appears in the menu bar, not the Dock.

### "Tray" Not Opened

Tray is not notarized by Apple yet, so the first time you open it, macOS blocks it with this message:

<img src="docs/images/not-opened-warning.png" alt="macOS dialog: “Tray” Not Opened. Apple could not verify “Tray” is free of malware that may harm your Mac or compromise your privacy. Buttons: Move to Trash, Done." width="260">

This happens on every Mac for apps downloaded from the internet that are not notarized. To open Tray:

1. Click **Done** (not Move to Trash).
2. Open **System Settings** > **Privacy & Security**.
3. Scroll down to "Tray was blocked to protect your Mac" and click **Open Anyway**.
4. Confirm with your password or Touch ID, then click **Open**.

You only do this once per Mac. Right-click > Open no longer skips the check on macOS 15 and later.

If you are comfortable with Terminal, this removes the download flag from your copy instead:

```sh
xattr -dr com.apple.quarantine /Applications/Tray.app
```

Once Tray is signed and notarized with an Apple Developer ID, the warning goes away for everyone.

### First run

- The first time you save a screenshot as a file, macOS asks to let Tray read that folder (usually the Desktop). Allow it so saved screenshots appear in Tray.
- Saved screenshots are found through Spotlight, so Spotlight indexing needs to be on.
- Right-click the menu bar icon for Settings, Clear All and Quit.

## Using the panel

| Action | How |
|---|---|
| Open the list | Click the Tray icon in the menu bar |
| Copy back to the clipboard | Hover a row and click Copy, or select it and press Return or Cmd+C |
| Share | Drag a row into any app |
| Pin | Hover and click Pin, or press P |
| Delete | Two-finger swipe sideways, the hover Delete button, or the Delete key |
| Undo a delete | Click Undo or press Cmd+Z within 5 seconds |
| Move between rows | Up and Down arrows |
| Close | Esc, click the icon again, or click anywhere else |

## This repository

| Folder | What is in it |
|---|---|
| `Tray/` | The macOS app (Swift, SwiftUI and AppKit). See [Tray/README.md](Tray/README.md). |
| `src/` | The website (Next.js App Router, TypeScript, Tailwind CSS, GSAP, Framer Motion) |
| `docs/` | How the site is built (`website.md`) and how the app panel looks and behaves (`app-design.md`) |
| `Tray/design/` | The panel design files |

Specs: `CLAUDE.md` (website) and `Tray/CLAUDE.md` (app). Design context: `PRODUCT.md`.

### Run the website

```sh
npm install
npm run dev
```

The site runs at http://localhost:3000. `npm run build` makes a production build and `npm run lint` checks the code.

The footer art in `public/footer-halftone.png` is pre-rendered. To regenerate it:

```sh
python3 scripts/halftone_footer.py public/footer-halftone.png
```

The favicon and touch icons in `src/app/` are made from the app icon. After changing the app icon, regenerate them:

```sh
python3 scripts/make_favicons.py
```

### Build the app

Needs the Xcode Command Line Tools (`xcode-select --install`); no Xcode project is required.

```sh
Tray/scripts/build-app.sh        # build Tray/build/Tray.app
Tray/scripts/make-dmg.sh         # universal build packaged as Tray/build/Tray.dmg
```

Signing, notarization and releases are covered in [Tray/README.md](Tray/README.md).

---

macOS is a trademark of Apple Inc. Tray is not affiliated with Apple.
