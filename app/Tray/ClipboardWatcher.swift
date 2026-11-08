import AppKit

/// Polls the general pasteboard and reports every new image placed on it.
/// macOS has no clipboard-change notification, so changeCount is checked on a timer.
final class ClipboardWatcher {
    /// Written alongside Tray's own clipboard writes so the watcher skips them.
    static let internalMarker = NSPasteboard.PasteboardType("com.tray.internal")

    var onImage: ((NSImage, Int) -> Void)?

    private let pasteboard = NSPasteboard.general
    private var lastChangeCount: Int
    private var timer: Timer?

    init() {
        lastChangeCount = pasteboard.changeCount
    }

    func start() {
        guard timer == nil else { return }
        let timer = Timer(timeInterval: 0.4, repeats: true) { [weak self] _ in
            self?.check()
        }
        timer.tolerance = 0.2
        RunLoop.main.add(timer, forMode: .common)
        self.timer = timer
    }

    func stop() {
        timer?.invalidate()
        timer = nil
    }

    private func check() {
        let changeCount = pasteboard.changeCount
        guard changeCount != lastChangeCount else { return }
        lastChangeCount = changeCount

        let types = pasteboard.types ?? []
        if types.contains(Self.internalMarker) { return }
        guard types.contains(.png) || types.contains(.tiff) else { return }
        guard let image = NSImage(pasteboard: pasteboard) else { return }

        onImage?(image, changeCount)
    }
}
