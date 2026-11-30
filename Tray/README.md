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

The app appears in the menu bar only. Take a screenshot to the clipboard
(Cmd+Ctrl+Shift+4) and it lands in Tray.

Debug builds accept `--args -TrayOpenPanel list` (or `settings`) to open the panel
on launch. Logs use the subsystem `app.tray.mac`:

```sh
/usr/bin/log stream --predicate 'subsystem == "app.tray.mac"' --info
```

Screenshots are stored in `~/Library/Application Support/Tray/`.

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
| `Store.swift` | PNG files and `index.json`, history limit, auto-cleanup, delete and restore |
| `StatusItemController.swift` | Menu bar icon, right-click menu, drop animation |
| `PanelController.swift` | The non-activating panel window, placement, outside click, key and swipe monitors |
| `PanelModel.swift` | Selection, copy, pin, delete with Undo, swipe, drag, keyboard |
| `PanelView.swift`, `RowView.swift`, `SettingsView.swift`, `EmptyStateView.swift` | SwiftUI views |
| `DragOut.swift` | AppKit drag session that shares a screenshot as a file |
