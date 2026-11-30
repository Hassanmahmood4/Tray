// Draws the Tray app icon: paper screenshots stacked in a space-gray desk tray
// on a brushed-aluminum tile. Writes a 1024px PNG.
// Usage: swift scripts/make-icon.swift <output.png>
import AppKit

let size: CGFloat = 1024
let out = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "icon.png"

func color(_ hex: UInt32, _ alpha: CGFloat = 1) -> NSColor {
    NSColor(srgbRed: CGFloat((hex >> 16) & 0xFF) / 255,
            green: CGFloat((hex >> 8) & 0xFF) / 255,
            blue: CGFloat(hex & 0xFF) / 255,
            alpha: alpha)
}

let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(size), pixelsHigh: Int(size),
                           bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
                           colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
let ctx = NSGraphicsContext.current!.cgContext

// macOS icon grid: an 824pt tile centered on the 1024 canvas.
let tile = CGRect(x: 100, y: 100, width: 824, height: 824)
let tilePath = NSBezierPath(roundedRect: tile, xRadius: 185, yRadius: 185)

// Tile shadow.
ctx.saveGState()
ctx.setShadow(offset: CGSize(width: 0, height: -10), blur: 28, color: color(0x000000, 0.30).cgColor)
color(0xD7D9DC).setFill()
tilePath.fill()
ctx.restoreGState()

// Aluminum surface with faint horizontal brushing.
ctx.saveGState()
tilePath.addClip()
NSGradient(colors: [color(0xEEF0F2), color(0xD7D9DC), color(0xC4C7CB)],
           atLocations: [0, 0.55, 1], colorSpace: .sRGB)!.draw(in: tile, angle: -90)
var seed: UInt64 = 7
func rand() -> CGFloat { seed = seed &* 6364136223846793005 &+ 1442695040888963407; return CGFloat(seed >> 33) / CGFloat(1 << 31) }
for _ in 0..<220 {
    let y = tile.minY + rand() * tile.height
    color(rand() > 0.5 ? 0xFFFFFF : 0x9EA2A7, 0.03 + rand() * 0.035).setFill()
    NSRect(x: tile.minX, y: y, width: tile.width, height: 1 + rand() * 1.5).fill()
}
ctx.restoreGState()

// A paper screenshot card with a little window inside it.
func card(center: CGPoint, width: CGFloat, height: CGFloat, angle: CGFloat, paper: UInt32, accent: UInt32) {
    ctx.saveGState()
    ctx.translateBy(x: center.x, y: center.y)
    ctx.rotate(by: angle * .pi / 180)
    let rect = CGRect(x: -width / 2, y: -height / 2, width: width, height: height)
    let path = NSBezierPath(roundedRect: rect, xRadius: 14, yRadius: 14)
    ctx.saveGState()
    ctx.setShadow(offset: CGSize(width: 0, height: -6), blur: 16, color: color(0x000000, 0.22).cgColor)
    color(paper).setFill()
    path.fill()
    ctx.restoreGState()
    color(0x000000, 0.08).setStroke()
    path.lineWidth = 2
    path.stroke()

    // Window title bar and content lines.
    let inset: CGFloat = 26
    let bar = CGRect(x: rect.minX + inset, y: rect.maxY - inset - 30, width: rect.width - inset * 2, height: 30)
    color(0xE6E8EB).setFill()
    NSBezierPath(roundedRect: bar, xRadius: 8, yRadius: 8).fill()
    for (i, dot) in [0xFF6159, 0xFFBD2E, 0x28C941].enumerated() {
        color(UInt32(dot)).setFill()
        NSBezierPath(ovalIn: CGRect(x: bar.minX + 14 + CGFloat(i) * 22, y: bar.midY - 7, width: 14, height: 14)).fill()
    }
    let lineWidths: [CGFloat] = [0.62, 0.84, 0.48]
    for (i, w) in lineWidths.enumerated() {
        let y = bar.minY - 40 - CGFloat(i) * 34
        color(i == 0 ? accent : 0xB9BDC3).setFill()
        NSBezierPath(roundedRect: CGRect(x: rect.minX + inset, y: y, width: (rect.width - inset * 2) * w, height: 16),
                     xRadius: 8, yRadius: 8).fill()
    }
    ctx.restoreGState()
}

// Back to front: three screenshots of different shapes, slightly tilted.
card(center: CGPoint(x: 470, y: 610), width: 470, height: 340, angle: 7, paper: 0xF7F7F8, accent: 0x9AA4B2)
card(center: CGPoint(x: 560, y: 585), width: 430, height: 330, angle: -6, paper: 0xFFFFFF, accent: 0x7C8696)
card(center: CGPoint(x: 512, y: 545), width: 500, height: 330, angle: 0, paper: 0xFFFFFF, accent: 0x2A3FBF)

// The tray: a space-gray box with a slanted front, covering the lower part of the stack.
let trayTop: CGFloat = 470, trayBottom: CGFloat = 230
let tray = NSBezierPath()
tray.move(to: CGPoint(x: 210, y: trayTop))
tray.line(to: CGPoint(x: 814, y: trayTop))
tray.line(to: CGPoint(x: 772, y: trayBottom + 30))
tray.curve(to: CGPoint(x: 732, y: trayBottom), controlPoint1: CGPoint(x: 766, y: trayBottom + 10), controlPoint2: CGPoint(x: 752, y: trayBottom))
tray.line(to: CGPoint(x: 292, y: trayBottom))
tray.curve(to: CGPoint(x: 252, y: trayBottom + 30), controlPoint1: CGPoint(x: 272, y: trayBottom), controlPoint2: CGPoint(x: 258, y: trayBottom + 10))
tray.close()

ctx.saveGState()
ctx.setShadow(offset: CGSize(width: 0, height: -14), blur: 30, color: color(0x000000, 0.35).cgColor)
color(0x3B3D40).setFill()
tray.fill()
ctx.restoreGState()

ctx.saveGState()
tray.addClip()
NSGradient(colors: [color(0x56595D), color(0x3B3D40), color(0x2B2D30)],
           atLocations: [0, 0.45, 1], colorSpace: .sRGB)!.draw(in: tray.bounds, angle: -90)
// Lit front lip.
color(0xFFFFFF, 0.28).setFill()
NSRect(x: 200, y: trayTop - 6, width: 624, height: 6).fill()
// Finger notch cut into the front.
color(0x000000, 0.28).setFill()
NSBezierPath(roundedRect: CGRect(x: 432, y: 330, width: 160, height: 34), xRadius: 17, yRadius: 17).fill()
color(0xFFFFFF, 0.10).setFill()
NSBezierPath(roundedRect: CGRect(x: 432, y: 328, width: 160, height: 4), xRadius: 2, yRadius: 2).fill()
ctx.restoreGState()

NSGraphicsContext.restoreGraphicsState()
try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: out))
print("Wrote \(out)")
