# Tray for macOS

A menu bar app that keeps your recent screenshots, so a new screenshot no longer
replaces the previous one on the clipboard. The full spec is in `CLAUDE.md`.

## Build and run

Needs macOS 14 or later and the Xcode Command Line Tools (`xcode-select --install`).
No Xcode project is required.

```sh
scripts/build-app.sh          # release build
scripts/build-app.sh debug    # debug build
open build/Tray.app
```

The app appears in the menu bar only. Take a screenshot, either to the clipboard
(Cmd+Ctrl+Shift+4) or saved as a file (Cmd+Shift+4), and it lands in Tray. Saved
files are found through Spotlight, so Spotlight indexing must be on; the first time,
macOS asks to let Tray read the folder where screenshots are saved.

Debug builds accept `--args -TrayOpenPanel list` (or `settings`) to open the panel
on launch, and `-TrayDebugClick x,y` to click a point in the panel window (in points
from its top-left) and log the result (separate several points with `;` to click
them about a second apart), for testing clicks without touching the mouse. Logs use the subsystem `app.tray.mac`:

```sh
/usr/bin/log stream --predicate 'subsystem == "app.tray.mac"' --info
```

Screenshots are stored in `~/Library/Application Support/Tray/`.

## Release

Release builds are universal (Apple Silicon and Intel). To package a `.dmg`:

```sh
scripts/make-dmg.sh
```

Without signing settings this makes an ad-hoc signed test build. For a public
release, Tray needs a Developer ID Application certificate (Apple Developer Program)
and a notarytool profile, created once:

```sh
xcrun notarytool store-credentials tray-notary --apple-id <email> --team-id <TEAMID>
DEVELOPER_ID="Developer ID Application: <Name> (<TEAMID>)" NOTARY_PROFILE=tray-notary scripts/make-dmg.sh
```

That signs the app with the hardened runtime, notarizes and staples the `.dmg`.

The `.dmg` window has a fixed layout: a cream background with "Drag Tray into
Applications", Tray on the left and Applications on the right. Finder writes that
layout while the script runs, so it opens a Finder window briefly. The background is
drawn by `scripts/make-dmg-background.swift`; the icon positions in `make-dmg.sh`
must match it.
Upload `build/Tray.dmg` to a GitHub Release; the website's Download button points
at the latest release.

## App icon

The icon is drawn in code and matches the website's loading screen: a highlighter-yellow
paper landing in the ink tray glyph (`src/components/tray-mark.tsx`), on a cream tile.
To regenerate it:

```sh
swift scripts/make-icon.swift Resources/Icon/AppIcon-1024.png
```

Then rebuild `Resources/AppIcon.icns` from that PNG with `sips` and `iconutil`
(sizes 16 to 512, each at 1x and 2x).

## Source layout

| File | Role |
|---|---|
| `ClipboardWatcher.swift` | Polls the pasteboard, reads images, writes Tray's own copies with a marker type |
| `ScreenCaptureWatcher.swift` | Spotlight query for screenshots macOS saves as files |
| `Store.swift` | PNG files and `index.json`, history limit, auto-cleanup, delete and restore |
| `StatusItemController.swift` | Menu bar icon, right-click menu, drop animation |
| `PanelController.swift` | The non-activating panel window, placement, outside click, key and swipe monitors |
| `PanelModel.swift` | Selection, copy, pin, delete with Undo, swipe, drag, keyboard |
| `PanelView.swift`, `RowView.swift`, `SettingsView.swift`, `EmptyStateView.swift` | SwiftUI views |
| `DragOut.swift` | AppKit drag session that shares a screenshot as a file |
| `PreviewController.swift` | The large preview beside the panel and its genie animation |
