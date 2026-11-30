#!/bin/bash
# Builds a universal release of Tray and packages it as build/Tray.dmg.
#
# Without signing settings this makes an ad-hoc signed .dmg for testing; macOS
# will warn that the app is from an unidentified developer.
#
# For a public release, set both:
#   DEVELOPER_ID    the signing identity, e.g. "Developer ID Application: Name (TEAMID)"
#   NOTARY_PROFILE  a notarytool keychain profile, created once with:
#                   xcrun notarytool store-credentials <profile> --apple-id <email> --team-id <TEAMID>
# The app and the .dmg are then signed with the hardened runtime, notarized and stapled.
set -euo pipefail

cd "$(dirname "$0")/.."
scripts/build-app.sh release

APP="build/Tray.app"
DMG="build/Tray.dmg"
VERSION="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' Resources/Info.plist)"

if [ -n "${DEVELOPER_ID:-}" ]; then
    codesign --force --options runtime --timestamp --sign "$DEVELOPER_ID" "$APP"
    codesign --verify --strict --verbose=2 "$APP"
fi

STAGE="build/dmg"
RW="build/Tray-rw.dmg"
rm -rf "$STAGE" "$DMG" "$RW"
mkdir -p "$STAGE/.background"
cp -R "$APP" "$STAGE/"
ln -s /Applications "$STAGE/Applications"
# One HiDPI TIFF holding both the 1x and 2x background (drawn by make-dmg-background.swift).
tiffutil -cathidpicheck Resources/DMG/background.png Resources/DMG/background@2x.png \
    -out "$STAGE/.background/background.tiff" >/dev/null

# Lay out the window in a writable image: Finder saves the background, window size
# and icon positions into the volume's .DS_Store. Layout matches the background art:
# a 660 x 400pt window with the icons centered at (180, 200) and (480, 200).
hdiutil create -quiet -volname "Tray" -srcfolder "$STAGE" -fs HFS+ -format UDRW -size 20m -ov "$RW"
rm -rf "$STAGE"
MOUNT="$(hdiutil attach -readwrite -noverify -noautoopen "$RW" | awk -F '\t' '/\/Volumes\// { print $NF }')"
VOLUME="$(basename "$MOUNT")"  # "Tray", or "Tray 1" if another Tray volume is mounted
osascript <<APPLESCRIPT
tell application "Finder"
    tell disk "$VOLUME"
        open
        set current view of container window to icon view
        set toolbar visible of container window to false
        set statusbar visible of container window to false
        set bounds of container window to {200, 120, 860, 548}
        set viewOptions to icon view options of container window
        set arrangement of viewOptions to not arranged
        set icon size of viewOptions to 112
        set text size of viewOptions to 13
        set background picture of viewOptions to file ".background:background.tiff"
        set position of item "Tray.app" of container window to {180, 200}
        set position of item "Applications" of container window to {480, 200}
        update without registering applications
        delay 1
        close
    end tell
end tell
APPLESCRIPT
sync
hdiutil detach -quiet "$MOUNT"
hdiutil convert -quiet "$RW" -format UDZO -imagekey zlib-level=9 -o "$DMG"
rm -f "$RW"

if [ -n "${DEVELOPER_ID:-}" ]; then
    codesign --force --timestamp --sign "$DEVELOPER_ID" "$DMG"
    if [ -n "${NOTARY_PROFILE:-}" ]; then
        xcrun notarytool submit "$DMG" --keychain-profile "$NOTARY_PROFILE" --wait
        xcrun stapler staple "$DMG"
        spctl --assess --type open --context context:primary-signature --verbose "$DMG"
    else
        echo "Signed but not notarized: set NOTARY_PROFILE to notarize."
    fi
else
    echo "Ad-hoc signed test build: set DEVELOPER_ID and NOTARY_PROFILE for a release."
fi

echo "Packaged $PWD/$DMG (Tray $VERSION)"
