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
rm -rf "$STAGE" "$DMG"
mkdir -p "$STAGE"
cp -R "$APP" "$STAGE/"
ln -s /Applications "$STAGE/Applications"
hdiutil create -quiet -volname "Tray" -srcfolder "$STAGE" -fs HFS+ -format UDZO -ov "$DMG"
rm -rf "$STAGE"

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
