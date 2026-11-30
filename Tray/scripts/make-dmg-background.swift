// Draws the background of the Tray.dmg window: cream like the app icon, a heading,
// an arrow from the app to the Applications folder, and the first-launch hint.
// Writes a 1x and a 2x PNG; make-dmg.sh combines them into one HiDPI TIFF.
// Usage: swift scripts/make-dmg-background.swift <out-1x.png> <out-2x.png>
// Layout must match make-dmg.sh: a 660 x 400pt window, icons centered at
// (180, 200) and (480, 200) from the top-left.
import AppKit

let width: CGFloat = 660
let height: CGFloat = 400

func color(_ hex: UInt32, _ alpha: CGFloat = 1) -> NSColor {
    NSColor(srgbRed: CGFloat((hex >> 16) & 0xFF) / 255,
            green: CGFloat((hex >> 8) & 0xFF) / 255,
            blue: CGFloat(hex & 0xFF) / 255,
            alpha: alpha)
}

let ink = color(0x24262A)
let secondary = color(0x5C5E63)

func render(scale: CGFloat, to path: String) {
    let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(width * scale), pixelsHigh: Int(height * scale),
                               bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
                               colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    rep.size = NSSize(width: width, height: height)
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)

    // Cream surface, as on the app icon.
    NSGradient(colors: [color(0xFBF6E9), color(0xF3EBD6)], atLocations: [0, 1], colorSpace: .sRGB)!
        .draw(in: NSRect(x: 0, y: 0, width: width, height: height), angle: -90)

    // Drawing uses a bottom-left origin; convert from the top-left layout.
    func top(_ y: CGFloat) -> CGFloat { height - y }

    func text(_ string: String, size: CGFloat, weight: NSFont.Weight, color: NSColor, centerY: CGFloat) {
        let paragraph = NSMutableParagraphStyle()
        paragraph.alignment = .center
        let attributes: [NSAttributedString.Key: Any] = [
            .font: NSFont.systemFont(ofSize: size, weight: weight),
            .foregroundColor: color,
            .paragraphStyle: paragraph,
        ]
        let bounds = (string as NSString).size(withAttributes: attributes)
        (string as NSString).draw(
            in: NSRect(x: 0, y: top(centerY) - bounds.height / 2, width: width, height: bounds.height),
            withAttributes: attributes
        )
    }

    text("Drag Tray into Applications", size: 20, weight: .semibold, color: ink, centerY: 62)

    // Arrow between the two icons, with a small highlighter-yellow paper riding on it.
    let y = top(196)
    let shaft = NSBezierPath()
    shaft.move(to: NSPoint(x: 268, y: y))
    shaft.line(to: NSPoint(x: 388, y: y))
    shaft.lineWidth = 3
    shaft.lineCapStyle = .round
    ink.setStroke()
    shaft.stroke()
    let head = NSBezierPath()
    head.move(to: NSPoint(x: 376, y: y + 11))
    head.line(to: NSPoint(x: 392, y: y))
    head.line(to: NSPoint(x: 376, y: y - 11))
    head.lineWidth = 3
    head.lineCapStyle = .round
    head.lineJoinStyle = .round
    head.stroke()

    let paper = NSBezierPath(roundedRect: NSRect(x: 314, y: y + 12, width: 26, height: 19), xRadius: 3, yRadius: 3)
    NSGraphicsContext.current!.cgContext.saveGState()
    let shadow = NSShadow()
    shadow.shadowColor = color(0x24262A, 0.18)
    shadow.shadowOffset = NSSize(width: 0, height: -1.5)
    shadow.shadowBlurRadius = 3
    shadow.set()
    color(0xF4F05A).setFill()
    paper.fill()
    NSGraphicsContext.current!.cgContext.restoreGState()
    color(0x24262A, 0.2).setStroke()
    paper.lineWidth = 1
    paper.stroke()

    // First-launch hint, while builds are not notarized.
    text("Opening Tray the first time: System Settings, Privacy & Security, Open Anyway.",
         size: 12, weight: .regular, color: secondary, centerY: 352)

    NSGraphicsContext.restoreGraphicsState()
    try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: path))
}

let args = CommandLine.arguments
render(scale: 1, to: args.count > 1 ? args[1] : "background.png")
render(scale: 2, to: args.count > 2 ? args[2] : "background@2x.png")
