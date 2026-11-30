import AppKit

/// Starts an AppKit drag session for a screenshot, so it can be dropped into any app
/// as a file. Dragging never deletes: Tray only offers a copy.
@MainActor
final class DragOut: NSObject, NSDraggingSource {
    weak var hostView: NSView?
    var onEnd: (() -> Void)?

    private static let nameFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.dateFormat = "yyyy-MM-dd 'at' HH.mm.ss"
        return formatter
    }()

    /// Call from a mouse-dragged event. Returns false if no drag could start.
    func begin(item: TrayItem, fileURL: URL, image: NSImage?) -> Bool {
        guard let view = hostView,
              let event = NSApp.currentEvent,
              event.type == .leftMouseDragged || event.type == .leftMouseDown,
              let shareURL = shareableCopy(of: fileURL, createdAt: item.createdAt)
        else { return false }

        let dragItem = NSDraggingItem(pasteboardWriter: shareURL as NSURL)
        let size = dragSize(width: item.pixelWidth, height: item.pixelHeight)
        let point = view.convert(event.locationInWindow, from: nil)
        let frame = NSRect(x: point.x - size.width / 2, y: point.y - size.height / 2, width: size.width, height: size.height)
        dragItem.setDraggingFrame(frame, contents: image ?? NSImage(contentsOf: fileURL))

        let session = view.beginDraggingSession(with: [dragItem], event: event, source: self)
        session.animatesToStartingPositionsOnCancelOrFail = true
        session.draggingFormation = .none
        return true
    }

    nonisolated func draggingSession(_ session: NSDraggingSession, sourceOperationMaskFor context: NSDraggingContext) -> NSDragOperation {
        context == .outsideApplication ? .copy : []
    }

    nonisolated func draggingSession(_ session: NSDraggingSession, endedAt screenPoint: NSPoint, operation: NSDragOperation) {
        MainActor.assumeIsolated { onEnd?() }
    }

    private func dragSize(width: Int, height: Int) -> NSSize {
        let maxSide: CGFloat = 160
        guard width > 0, height > 0 else { return NSSize(width: maxSide, height: maxSide * 2 / 3) }
        let scale = maxSide / CGFloat(max(width, height))
        return NSSize(width: CGFloat(width) * scale, height: CGFloat(height) * scale)
    }

    /// Stored files are named by UUID. Drops get a readable name, like the
    /// system's own "Screenshot 2026-11-30 at 10.12.03.png".
    private func shareableCopy(of url: URL, createdAt: Date) -> URL? {
        let fm = FileManager.default
        let folder = fm.temporaryDirectory
            .appendingPathComponent("Tray Drag", isDirectory: true)
            .appendingPathComponent(url.deletingPathExtension().lastPathComponent, isDirectory: true)
        let target = folder.appendingPathComponent("Screenshot \(Self.nameFormatter.string(from: createdAt)).png")
        if fm.fileExists(atPath: target.path) { return target }
        do {
            try fm.createDirectory(at: folder, withIntermediateDirectories: true)
            do {
                try fm.linkItem(at: url, to: target)
            } catch {
                try fm.copyItem(at: url, to: target)
            }
            return target
        } catch {
            return nil
        }
    }
}
