"""Builds the website's icons from the macOS app icon, so the browser tab and the
app share one logo.

Usage: python3 scripts/make_favicons.py
Reads  Tray/Resources/Icon/AppIcon-1024.png
Writes src/app/favicon.ico   16, 32 and 48px, for browser tabs
       src/app/icon.png      512px, for browsers that prefer PNG
       src/app/apple-icon.png 180px square, for iOS home screens (iOS rounds it)
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "Tray/Resources/Icon/AppIcon-1024.png"
OUT = ROOT / "src/app"

# The app icon follows the macOS grid: an 824px tile inset 100px on a 1024 canvas.
# For small sizes the tile is cropped closer to the glyph so the tray stays legible.
TIGHT_INSET = 100 + 70
CREAM = (245, 238, 219, 255)


def rounded(image: Image.Image, radius_ratio: float = 0.225) -> Image.Image:
    """Applies rounded corners, drawn at 4x and scaled down for smooth edges."""
    size = image.size[0]
    scale = 4
    mask = Image.new("L", (size * scale, size * scale), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (0, 0, size * scale - 1, size * scale - 1), radius=int(size * scale * radius_ratio), fill=255
    )
    mask = mask.resize((size, size), Image.LANCZOS)
    result = image.copy()
    result.putalpha(mask)
    return result


def main() -> None:
    source = Image.open(SOURCE).convert("RGBA")
    tight = source.crop((TIGHT_INSET, TIGHT_INSET, 1024 - TIGHT_INSET, 1024 - TIGHT_INSET))

    # Fill the crop's corners (outside the original tile) with cream before rounding.
    solid = Image.new("RGBA", tight.size, CREAM)
    solid.alpha_composite(tight)

    tab = rounded(solid.resize((512, 512), Image.LANCZOS))
    tab.save(OUT / "icon.png", optimize=True)
    tab.save(OUT / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])

    # iOS masks the icon itself, so this one stays square with no transparency.
    solid.resize((180, 180), Image.LANCZOS).convert("RGB").save(OUT / "apple-icon.png", optimize=True)

    for name in ("favicon.ico", "icon.png", "apple-icon.png"):
        print("Wrote", OUT / name)


if __name__ == "__main__":
    main()
