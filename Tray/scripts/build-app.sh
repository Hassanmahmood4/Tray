#!/bin/bash
# Compiles Tray with swiftc and wraps the binary in build/Tray.app.
# Needs only the Command Line Tools (no Xcode project).
# Usage: scripts/build-app.sh [debug|release]   (default: release)
set -euo pipefail

cd "$(dirname "$0")/.."
CONFIG="${1:-release}"
ARCH="$(uname -m)"
SDK="$(xcrun --sdk macosx --show-sdk-path)"

if [ "$CONFIG" = "release" ]; then
    OPT=(-O -whole-module-optimization)
else
    OPT=(-Onone -g -DDEBUG)
fi

APP="build/Tray.app"
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"

xcrun swiftc \
    -sdk "$SDK" \
    -target "$ARCH-apple-macosx14.0" \
    -swift-version 5 \
    -parse-as-library \
    -module-name Tray \
    "${OPT[@]}" \
    Sources/Tray/*.swift \
    -o "$APP/Contents/MacOS/Tray"

cp Resources/Info.plist "$APP/Contents/Info.plist"
cp Resources/AppIcon.icns "$APP/Contents/Resources/AppIcon.icns"

# Ad-hoc signature for local runs. Release builds are signed with a
# Developer ID and notarized separately.
codesign --force --sign - "$APP" >/dev/null

echo "Built $PWD/$APP"
