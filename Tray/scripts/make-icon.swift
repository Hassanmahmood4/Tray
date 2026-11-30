// Draws the Tray app icon: the website loader's moment, a yellow paper landing in
// the ink tray glyph, on a cream tile. Writes a 1024px PNG.
// The glyph paths match src/components/tray-mark.tsx (24 x 24 viewBox), and the
// paper's size and landing spot match .tray-loader-paper in src/app/globals.css.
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

let ink = color(0x24262A)
let highlighter = color(0xF4F05A)

let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(size), pixelsHigh: Int(size),
                           bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
                           colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
let ctx = NSGraphicsContext.current!.cgContext

// macOS icon grid: an 824pt tile centered on the 1024 canvas.
let tile = CGRect(x: 100, y: 100, width: 824, height: 824)
let tilePath = NSBezierPath(roundedRect: tile, xRadius: 185, yRadius: 185)

ctx.saveGState()
ctx.setShadow(offset: CGSize(width: 0, height: -10), blur: 28, color: color(0x000000, 0.28).cgColor)
color(0xF5EEDB).setFill()
tilePath.fill()
ctx.restoreGState()

// Cream paper surface, a touch lighter at the top.
ctx.saveGState()
tilePath.addClip()
NSGradient(colors: [color(0xFBF6E9), color(0xF5EEDB), color(0xEDE3CA)],
           atLocations: [0, 0.55, 1], colorSpace: .sRGB)!.draw(in: tile, angle: -90)
// Faint inner edge so the tile holds its shape on light backgrounds.
color(0x000000, 0.06).setStroke()
let edge = NSBezierPath(roundedRect: tile.insetBy(dx: 1, dy: 1), xRadius: 184, yRadius: 184)
edge.lineWidth = 2
edge.stroke()
ctx.restoreGState()

// Work in the glyph's own 24 x 24 space (y down, like the SVG), centered on the tile.
let scale: CGFloat = 27
ctx.saveGState()
ctx.translateBy(x: 512, y: 512)
ctx.scaleBy(x: scale, y: -scale)
ctx.translateBy(x: -12, y: -13.5)

// The yellow paper at the end of its drop (48px loader box = 2px per unit):
// 18 x 13px, centered, top at 30% plus the 6px landing offset.
let paper = CGRect(x: 7.5, y: 10.2, width: 9, height: 6.5)
ctx.saveGState()
ctx.translateBy(x: paper.midX, y: paper.midY)
ctx.rotate(by: -3 * .pi / 180)
ctx.translateBy(x: -paper.midX, y: -paper.midY)
let paperPath = CGPath(roundedRect: paper, cornerWidth: 1, cornerHeight: 1, transform: nil)
ctx.saveGState()
ctx.setShadow(offset: CGSize(width: 0, height: -0.6 * scale), blur: 1.6 * scale, color: color(0x24262A, 0.10).cgColor)
ctx.addPath(paperPath)
ctx.setFillColor(highlighter.cgColor)
ctx.fillPath()
ctx.restoreGState()
ctx.addPath(paperPath)
ctx.setStrokeColor(color(0x24262A, 0.12).cgColor)
ctx.setLineWidth(0.35)
ctx.strokePath()
ctx.restoreGState()

// The tray glyph, drawn over the paper as in the loader.
ctx.setStrokeColor(ink.cgColor)
ctx.setLineWidth(1.9)
ctx.setLineCap(.round)
ctx.setLineJoin(.round)

let tray = CGMutablePath()
// M4 13.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4.5
tray.move(to: CGPoint(x: 4, y: 13.5))
tray.addLine(to: CGPoint(x: 4, y: 18))
tray.addArc(tangent1End: CGPoint(x: 4, y: 20), tangent2End: CGPoint(x: 6, y: 20), radius: 2)
tray.addLine(to: CGPoint(x: 18, y: 20))
tray.addArc(tangent1End: CGPoint(x: 20, y: 20), tangent2End: CGPoint(x: 20, y: 18), radius: 2)
tray.addLine(to: CGPoint(x: 20, y: 13.5))
// M4 13.5h4.2l1.4 2.3h4.8l1.4-2.3H20
tray.move(to: CGPoint(x: 4, y: 13.5))
tray.addLine(to: CGPoint(x: 8.2, y: 13.5))
tray.addLine(to: CGPoint(x: 9.6, y: 15.8))
tray.addLine(to: CGPoint(x: 14.4, y: 15.8))
tray.addLine(to: CGPoint(x: 15.8, y: 13.5))
tray.addLine(to: CGPoint(x: 20, y: 13.5))
// M7 10.5h10 and M8.5 7h7: the two sheets above the tray
tray.move(to: CGPoint(x: 7, y: 10.5))
tray.addLine(to: CGPoint(x: 17, y: 10.5))
tray.move(to: CGPoint(x: 8.5, y: 7))
tray.addLine(to: CGPoint(x: 15.5, y: 7))
ctx.addPath(tray)
ctx.strokePath()
ctx.restoreGState()

NSGraphicsContext.restoreGraphicsState()
try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: out))
print("Wrote \(out)")
