"""
Renders the footer art: a halftone landscape whose hills are piles of paper
screenshots and space-gray trays, with a few cards drifting down.

Usage: python3 scripts/halftone_footer.py public/footer-halftone.png

The scene is first drawn as an ink-density map (0 = paper, 255 = full ink),
then sampled on a staggered grid into dots of Space gray on a transparent
background. Seeded, so the output is stable between runs.
"""

import math
import random
import sys

from PIL import Image, ImageDraw, ImageFilter

W, H = 2880, 640          # output size, shown at 1440 x 320
SPACING = 11              # dot pitch in px
INK = (59, 61, 64)        # Space gray #3B3D40
random.seed(7)


def rotated_rect(cx, cy, w, h, deg):
    a = math.radians(deg)
    ca, sa = math.cos(a), math.sin(a)
    pts = []
    for dx, dy in ((-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)):
        pts.append((cx + dx * ca - dy * sa, cy + dx * sa + dy * ca))
    return pts


def hill_y(x, base, amp, phase, freq):
    return base - amp * (0.6 * math.sin(x * freq + phase) + 0.4 * math.sin(x * freq * 2.3 + phase * 1.7))


def paper(draw, cx, cy, w, h, deg):
    """A sheet: light face, dark outline and a soft shadow edge underneath."""
    draw.polygon(rotated_rect(cx + 6, cy + 10, w, h, deg), fill=150)
    draw.polygon(rotated_rect(cx, cy, w, h, deg), fill=28)
    # a printed screenshot: a header bar and a couple of lines
    draw.polygon(rotated_rect(cx, cy - h * 0.34, w * 0.86, h * 0.14, deg), fill=120)
    draw.polygon(rotated_rect(cx - w * 0.12, cy + h * 0.02, w * 0.5, h * 0.06, deg), fill=95)
    draw.polygon(rotated_rect(cx - w * 0.18, cy + h * 0.18, w * 0.38, h * 0.06, deg), fill=80)
    draw.line(rotated_rect(cx, cy, w, h, deg) + [rotated_rect(cx, cy, w, h, deg)[0]], fill=210, width=5)


def tray(draw, cx, cy, w):
    """A desk tray seen slightly from above: dark front wall, darker floor."""
    h = w * 0.36
    draw.polygon([(cx - w * 0.44, cy - h * 0.5), (cx + w * 0.44, cy - h * 0.5),
                  (cx + w * 0.5, cy + h * 0.1), (cx - w * 0.5, cy + h * 0.1)], fill=230)
    draw.rectangle([cx - w * 0.5, cy + h * 0.05, cx + w * 0.5, cy + h * 0.5], fill=200)
    draw.line([(cx - w * 0.5, cy + h * 0.06), (cx + w * 0.5, cy + h * 0.06)], fill=120, width=6)


def scene():
    img = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(img)

    # Back range: soft hills fading upward
    for layer, (base, amp, phase, freq, ink) in enumerate([
        (400, 120, 0.4, 0.0019, 45),
        (500, 90, 2.1, 0.0027, 85),
    ]):
        pts = [(x, hill_y(x, base, amp, phase, freq)) for x in range(0, W + 1, 8)]
        d.polygon(pts + [(W, H), (0, H)], fill=ink)

    # Piles of paper and trays along the ridge lines
    for x in range(-60, W + 120, 150):
        x += random.uniform(-30, 30)
        ridge = hill_y(x, 560, 110, 2.1, 0.0027)
        # Taller piles on the peaks, a single sheet in the valleys
        height = (560 - ridge + 110) / 220
        layers = 1 + int(height * 4 + random.random())
        for k in range(layers):
            w = random.uniform(150, 230)
            h = w * random.choice([0.62, 0.75, 1.0, 0.56])
            paper(d, x + random.uniform(-40, 40), ridge + 40 - k * 34 + random.uniform(-10, 10), w, h, random.uniform(-18, 18))
        if random.random() < 0.45:
            tray(d, x + random.uniform(-50, 50), ridge + 70, random.uniform(220, 300))

    # Foreground ground, darkest at the bottom edge
    for y in range(H - 70, H):
        t = (y - (H - 70)) / 70
        d.line([(0, y), (W, y)], fill=int(120 + 80 * t))

    # A few cards drifting down through the sky
    for cx, cy, w, deg in [(420, 120, 120, -14), (1180, 70, 96, 10), (1720, 160, 130, -6), (2420, 100, 110, 16)]:
        paper(d, cx, cy, w, w * 0.7, deg)

    # Vertical fade so the top melts into the page
    fade = Image.linear_gradient("L").resize((W, H))
    img = Image.composite(img, Image.new("L", (W, H), 0), fade.point(lambda v: min(255, int(v * 1.6))))
    return img.filter(ImageFilter.GaussianBlur(2.2))


def halftone(density):
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(out)
    px = density.load()
    row = 0
    y = SPACING / 2
    while y < H:
        x = SPACING / 2 + (SPACING / 2 if row % 2 else 0)
        while x < W:
            v = px[int(x), int(y)] / 255
            if v > 0.04:
                r = math.sqrt(v) * SPACING * 0.62
                d.ellipse([x - r, y - r, x + r, y + r], fill=INK + (255,))
            x += SPACING
        y += SPACING * 0.866
        row += 1
    return out


if __name__ == "__main__":
    target = sys.argv[1] if len(sys.argv) > 1 else "footer-halftone.png"
    halftone(scene()).save(target, optimize=True)
    print("wrote", target)
