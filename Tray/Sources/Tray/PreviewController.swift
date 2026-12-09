import AppKit
import ImageIO

/// Borderless window that never takes focus, so the panel keeps the keyboard.
private final class PreviewWindow: NSPanel {
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }

    init() {
        super.init(contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: true)
        isOpaque = false
        backgroundColor = .clear
        isFloatingPanel = true
        level = .popUpMenu
        hidesOnDeactivate = false
        isMovable = false
        animationBehavior = .none
        collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .transient, .ignoresCycle]
        isReleasedWhenClosed = false
    }
}

/// The large screenshot. A click closes the preview; a drag shares the image like a row does.
private final class PreviewImageView: NSView {
    var onClick: (() -> Void)?
    var onDrag: (() -> Void)?
    private var downPoint: NSPoint?
    private var dragged = false

    static let cornerRadius: CGFloat = 10

    override init(frame: NSRect) {
        super.init(frame: frame)
        wantsLayer = true
        guard let layer else { return }
        layer.contentsGravity = .resizeAspectFill
        layer.cornerRadius = Self.cornerRadius
        layer.cornerCurve = .continuous
        layer.masksToBounds = true
        layer.borderWidth = 0.5
        layer.borderColor = NSColor.black.withAlphaComponent(0.22).cgColor
        layer.backgroundColor = NSColor.windowBackgroundColor.cgColor
        setAccessibilityElement(true)
        setAccessibilityRole(.image)
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

    var image: CGImage? {
        get { layer?.contents.map { $0 as! CGImage } }
        set { layer?.contents = newValue }
    }

    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }

    override func mouseDown(with event: NSEvent) {
        downPoint = event.locationInWindow
        dragged = false
    }

    override func mouseDragged(with event: NSEvent) {
        guard !dragged, let start = downPoint else { return }
        let point = event.locationInWindow
        guard hypot(point.x - start.x, point.y - start.y) > 4 else { return }
        dragged = true
        onDrag?()
    }

    override func mouseUp(with event: NSEvent) {
        defer { downPoint = nil }
        if downPoint != nil, !dragged { onClick?() }
    }
}

/// Draws the screenshot as columns and bends them along the genie curve, the way
/// windows minimize into the Dock. Each column is mapped onto an exact
/// four-sided shape, so the curved edges stay smooth. Progress 0 is the full preview, 1 is the
/// image tucked into its thumbnail.
private final class GenieView: NSView {
    private var columns: [CALayer] = []
    private var source: CGRect = .zero
    private var target: CGRect = .zero
    private var link: CADisplayLink?
    private var start: CFTimeInterval = 0
    private var duration: CFTimeInterval = 0.3
    private var reversed = false
    private var completion: (() -> Void)?

    override init(frame: NSRect) {
        super.init(frame: frame)
        wantsLayer = true
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

    var isRunning: Bool { link != nil }

    /// Sets the image and the two rects, in this view's coordinates.
    func prepare(image: CGImage, from source: CGRect, to target: CGRect) {
        self.source = source
        self.target = target
        let count = min(max(Int(source.width / 8), 24), 120)
        if columns.count != count {
            columns.forEach { $0.removeFromSuperlayer() }
            columns = (0..<count).map { index in
                let column = CALayer()
                column.contentsGravity = .resize
                column.contentsRect = CGRect(x: CGFloat(index) / CGFloat(count), y: 0, width: 1 / CGFloat(count), height: 1)
                column.minificationFilter = .trilinear
                column.anchorPoint = .zero
                column.position = .zero
                column.bounds = CGRect(x: 0, y: 0, width: 1, height: 1)
                // Smooth the curved top and bottom; the sides meet the next column.
                column.allowsEdgeAntialiasing = true
                column.edgeAntialiasingMask = [.layerTopEdge, .layerBottomEdge]
                layer?.addSublayer(column)
                return column
            }
        }
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        columns.forEach { $0.contents = image }
        CATransaction.commit()
    }

    /// Runs from the preview into the thumbnail, or the other way when reversed.
    func run(reversed: Bool, duration: CFTimeInterval, completion: @escaping () -> Void) {
        stop()
        self.reversed = reversed
        self.duration = duration
        self.completion = completion
        apply(progress: reversed ? 1 : 0)
        start = CACurrentMediaTime()
        let link = displayLink(target: self, selector: #selector(step))
        link.add(to: .main, forMode: .common)
        self.link = link
    }

    func stop() {
        link?.invalidate()
        link = nil
        completion = nil
    }

    @objc private func step(_ link: CADisplayLink) {
        let elapsed = min((CACurrentMediaTime() - start) / duration, 1)
        apply(progress: reversed ? 1 - elapsed : elapsed)
        guard elapsed >= 1 else { return }
        let done = completion
        stop()
        done?()
    }

    func apply(progress: CGFloat) {
        let edges = Self.edges(source: source, target: target, progress: progress, count: columns.count)
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        for (index, column) in columns.enumerated() where index + 1 < edges.count {
            let a = edges[index], b = edges[index + 1]
            // A slight overlap hides seams between columns.
            let left = a.x < b.x ? a.x - 0.25 : a.x + 0.25
            let right = a.x < b.x ? b.x + 0.25 : b.x - 0.25
            column.transform = Self.quad(
                CGPoint(x: left, y: a.low), CGPoint(x: right, y: b.low),
                CGPoint(x: right, y: b.high), CGPoint(x: left, y: a.high)
            )
        }
        // The last stretch fades into the thumbnail underneath.
        layer?.opacity = Float(1 - Self.smooth((progress - 0.8) / 0.2))
        CATransaction.commit()
    }

    /// The genie in two overlapping stages: the edges curve into a funnel that
    /// narrows toward the thumbnail, then the image slides down the funnel and
    /// is squeezed into the thumbnail's width.
    /// The column edges: each one's x and its bottom and top.
    static func edges(source s: CGRect, target t: CGRect, progress: CGFloat, count: Int) -> [(x: CGFloat, low: CGFloat, high: CGFloat)] {
        guard count > 0, s.width > 0, t.width > 0 else { return [] }
        // Work along an axis u that points from the preview toward the thumbnail.
        let direction: CGFloat = t.midX >= s.midX ? 1 : -1
        let far = direction > 0 ? s.minX * direction : s.maxX * direction
        let near = direction > 0 ? t.minX * direction : t.maxX * direction
        let span = max(near - far, 1)

        let curve = ease(progress / 0.45)
        let slide = ease((progress - 0.2) / 0.8)
        let shift = (near - far) * slide
        let squeeze = t.width / s.width

        var edges: [(x: CGFloat, low: CGFloat, high: CGFloat)] = []
        edges.reserveCapacity(count + 1)
        for index in 0...count {
            let x = s.minX + s.width * CGFloat(index) / CGFloat(count)
            var u = x * direction + shift
            if u > near { u = near + (u - near) * squeeze }
            let funnel = smooth((u - far) / span)
            let low = lerp(s.minY, lerp(s.minY, t.minY, funnel), curve)
            let high = lerp(s.maxY, lerp(s.maxY, t.maxY, funnel), curve)
            edges.append((u * direction, low, high))
        }
        return edges
    }

    /// The perspective transform that maps the unit square onto a quadrilateral,
    /// corners given counterclockwise from (0, 0).
    static func quad(_ p0: CGPoint, _ p1: CGPoint, _ p2: CGPoint, _ p3: CGPoint) -> CATransform3D {
        let dx1 = p1.x - p2.x, dx2 = p3.x - p2.x, dx3 = p0.x - p1.x + p2.x - p3.x
        let dy1 = p1.y - p2.y, dy2 = p3.y - p2.y, dy3 = p0.y - p1.y + p2.y - p3.y
        var g: CGFloat = 0, h: CGFloat = 0
        let det = dx1 * dy2 - dx2 * dy1
        if abs(det) > .ulpOfOne, abs(dx3) > 1e-6 || abs(dy3) > 1e-6 {
            g = (dx3 * dy2 - dx2 * dy3) / det
            h = (dx1 * dy3 - dx3 * dy1) / det
        }
        var m = CATransform3DIdentity
        m.m11 = p1.x - p0.x + g * p1.x
        m.m12 = p1.y - p0.y + g * p1.y
        m.m14 = g
        m.m21 = p3.x - p0.x + h * p3.x
        m.m22 = p3.y - p0.y + h * p3.y
        m.m24 = h
        m.m41 = p0.x
        m.m42 = p0.y
        return m
    }

    private static func clamp(_ value: CGFloat) -> CGFloat { min(max(value, 0), 1) }

    private static func lerp(_ a: CGFloat, _ b: CGFloat, _ amount: CGFloat) -> CGFloat { a + (b - a) * amount }

    static func smooth(_ value: CGFloat) -> CGFloat {
        let x = clamp(value)
        return x * x * (3 - 2 * x)
    }

    private static func ease(_ value: CGFloat) -> CGFloat {
        let x = clamp(value)
        return x < 0.5 ? 4 * x * x * x : 1 - pow(-2 * x + 2, 3) / 2
    }
}

/// Shows a screenshot at a large size beside the panel. It comes out of the row's
/// thumbnail with a genie effect and goes back into it on close.
@MainActor
final class PreviewController {
    private let window = PreviewWindow()
    private let imageView = PreviewImageView()
    private let overlay = PreviewWindow()
    private let genie = GenieView()
    private let dragOut = DragOut()

    private(set) var itemID: UUID?
    private var item: TrayItem?
    private var fileURL: URL?
    private var loadToken = UUID()

    /// Clicking the large image.
    var onClick: (() -> Void)?

    private static let openDuration: CFTimeInterval = 0.36
    private static let closeDuration: CFTimeInterval = 0.28

    init() {
        window.hasShadow = true
        window.contentView = imageView
        overlay.hasShadow = false
        overlay.ignoresMouseEvents = true
        overlay.contentView = genie
        dragOut.hostView = imageView

        imageView.onClick = { [weak self] in self?.onClick?() }
        imageView.onDrag = { [weak self] in
            guard let self, let item = self.item, let url = self.fileURL else { return }
            _ = self.dragOut.begin(item: item, fileURL: url, image: self.imageView.image.map { NSImage(cgImage: $0, size: .zero) })
        }
    }

    /// Opens the preview, or switches it to another screenshot when already open.
    /// Rects are in screen coordinates; `thumbnail` is nil when the row is out of view.
    func show(item: TrayItem, fileURL: URL, thumbnail: NSRect?, panel: NSRect, screen: NSScreen, reduceMotion: Bool) {
        let switching = itemID != nil
        itemID = item.id
        self.item = item
        self.fileURL = fileURL
        let frame = Self.previewFrame(for: item, thumbnail: thumbnail, panel: panel, screen: screen)
        let token = UUID()
        loadToken = token
        let maxPixels = Int(max(frame.width, frame.height) * screen.backingScaleFactor)
        imageView.setAccessibilityLabel("Preview of screenshot, \(RelativeTime.string(for: item.createdAt)), \(item.pixelWidth) by \(item.pixelHeight)")

        Task.detached(priority: .userInitiated) {
            let image = Self.loadImage(url: fileURL, maxPixels: maxPixels)
            await MainActor.run { [weak self] in
                guard let self, self.loadToken == token, let image else { return }
                self.present(image: image, frame: frame, thumbnail: thumbnail, switching: switching, reduceMotion: reduceMotion)
            }
        }
    }

    private func present(image: CGImage, frame: NSRect, thumbnail: NSRect?, switching: Bool, reduceMotion: Bool) {
        imageView.image = image
        window.setFrame(frame, display: true)
        window.invalidateShadow()

        // A switch replaces the image in place; only the first open animates.
        if switching || genie.isRunning {
            finishOverlay()
            window.alphaValue = 1
            window.orderFrontRegardless()
            return
        }

        guard !reduceMotion, let thumbnail else {
            window.alphaValue = 0
            window.orderFrontRegardless()
            NSAnimationContext.runAnimationGroup { context in
                context.duration = 0.2
                window.animator().alphaValue = 1
            }
            return
        }

        window.alphaValue = 1
        startGenie(image: image, preview: frame, thumbnail: thumbnail)
        genie.run(reversed: true, duration: Self.openDuration) { [weak self] in
            guard let self else { return }
            self.window.orderFrontRegardless()
            self.overlay.orderOut(nil)
        }
    }

    /// Closes the preview. With a thumbnail rect it goes back into it with the
    /// genie; otherwise it fades.
    func close(thumbnail: NSRect?, reduceMotion: Bool) {
        guard itemID != nil else { return }
        itemID = nil
        item = nil
        loadToken = UUID()
        finishOverlay()
        guard window.isVisible else { return }

        guard !reduceMotion, let thumbnail, let image = imageView.image else {
            NSAnimationContext.runAnimationGroup({ context in
                context.duration = 0.15
                window.animator().alphaValue = 0
            }, completionHandler: { [weak self] in
                MainActor.assumeIsolated {
                    guard let self, self.itemID == nil else { return }
                    self.window.orderOut(nil)
                }
            })
            return
        }

        startGenie(image: image, preview: window.frame, thumbnail: thumbnail)
        window.orderOut(nil)
        genie.run(reversed: false, duration: Self.closeDuration) { [weak self] in
            self?.overlay.orderOut(nil)
        }
    }

    private func startGenie(image: CGImage, preview: NSRect, thumbnail: NSRect) {
        let area = preview.union(thumbnail).insetBy(dx: -8, dy: -8)
        overlay.setFrame(area, display: false)
        genie.frame = NSRect(origin: .zero, size: area.size)
        let origin = area.origin
        genie.prepare(
            image: image,
            from: preview.offsetBy(dx: -origin.x, dy: -origin.y),
            to: thumbnail.offsetBy(dx: -origin.x, dy: -origin.y)
        )
        overlay.orderFrontRegardless()
    }

    private func finishOverlay() {
        genie.stop()
        overlay.orderOut(nil)
    }

    /// Beside the panel on the side with more room, level with the thumbnail,
    /// at the screenshot's own size or smaller.
    private static func previewFrame(for item: TrayItem, thumbnail: NSRect?, panel: NSRect, screen: NSScreen) -> NSRect {
        let visible = screen.visibleFrame
        let gap: CGFloat = 12
        let edge: CGFloat = 16
        let roomLeft = panel.minX - visible.minX
        let roomRight = visible.maxX - panel.maxX
        let onLeft = roomLeft >= roomRight

        let boxWidth = max(min((onLeft ? roomLeft : roomRight) - gap - edge, visible.width * 0.6), 160)
        let boxHeight = visible.height * 0.8
        let scale = screen.backingScaleFactor
        var width = max(CGFloat(item.pixelWidth), 1) / scale
        var height = max(CGFloat(item.pixelHeight), 1) / scale
        // Tiny captures grow a little so the preview is worth opening.
        let grow = max(1, 160 / max(width, height))
        let fit = min(grow, boxWidth / width, boxHeight / height)
        width = (width * fit).rounded()
        height = (height * fit).rounded()

        let x = onLeft ? panel.minX - gap - width : panel.maxX + gap
        let anchorY = thumbnail?.midY ?? (panel.maxY - 120)
        let y = min(max(anchorY - height / 2, visible.minY + edge), visible.maxY - edge - height)
        return NSRect(x: x, y: y, width: width, height: height)
    }

    nonisolated private static func loadImage(url: URL, maxPixels: Int) -> CGImage? {
        guard let source = CGImageSourceCreateWithURL(url as CFURL, nil) else { return nil }
        let options: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceThumbnailMaxPixelSize: max(maxPixels, 64),
        ]
        return CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary)
    }
}
