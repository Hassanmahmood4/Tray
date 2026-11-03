# Tray app

The native macOS menu bar app. The full spec is in `../Tray/CLAUDE.md`; build it in the order listed there.

The Xcode project is generated from `project.yml` with XcodeGen, so the code can be written on any machine and the project file never needs hand edits. `Tray.xcodeproj` is not committed.

## Build and run (Mac)

One-time setup:

```bash
brew install xcodegen
```

After every pull:

```bash
cd app
xcodegen
open Tray.xcodeproj
```

In Xcode, pick your team under Signing & Capabilities the first time, then press Cmd+R. Tray has no Dock icon; look for the tray glyph in the menu bar.

## Check the current step

Steps 1 and 2 are in place: the menu bar icon and the clipboard watcher.

1. Right-click the icon: a menu with "Quit Tray" appears.
2. Press Cmd+Ctrl+Shift+4 and take a screenshot.
3. In the Xcode console, a line like `Tray captured image 1440 x 900` appears.
4. Copying text does not log anything.

## Workflow

- One branch and one pull request per build step, for example `app/step-3-storage`.
- New Swift files go anywhere under `app/Tray/`; run `xcodegen` again to pick them up.
- Report build errors or console output back on the pull request.
