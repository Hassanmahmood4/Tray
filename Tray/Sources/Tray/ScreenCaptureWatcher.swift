import AppKit
import OSLog

/// Catches screenshots that macOS saves as files (Cmd+Shift+3, or Cmd+Shift+4 with the
/// default save location). Spotlight marks every system screenshot with
/// kMDItemIsScreenCapture, so a live query finds new ones wherever they are saved.
/// The original file stays where macOS put it; Tray keeps its own PNG copy.
@MainActor
final class ScreenCaptureWatcher {
    var onCapture: ((Capture) -> Void)?

    private let query = NSMetadataQuery()
    private var seenPaths: Set<String> = []
    private var observers: [NSObjectProtocol] = []
    private let log = Logger(subsystem: "app.tray.mac", category: "files")

    func start() {
        // Only screenshots taken from now on; older ones are not imported.
        let since = Date() as NSDate
        query.predicate = NSPredicate(
            format: "kMDItemIsScreenCapture == 1 AND kMDItemContentTypeTree == 'public.image' AND kMDItemContentCreationDate >= %@",
            since
        )
        query.searchScopes = [NSMetadataQueryLocalComputerScope]
        query.notificationBatchingInterval = 0.2

        let center = NotificationCenter.default
        for name in [NSNotification.Name.NSMetadataQueryDidUpdate, .NSMetadataQueryDidFinishGathering] {
            observers.append(center.addObserver(forName: name, object: query, queue: .main) { [weak self] note in
                // Spotlight may report a file as added or, once indexed, as changed.
                let keys = [NSMetadataQueryUpdateAddedItemsKey, NSMetadataQueryUpdateChangedItemsKey]
                let items = keys.flatMap { note.userInfo?[$0] as? [NSMetadataItem] ?? [] }
                let paths = items.compactMap { $0.value(forAttribute: NSMetadataItemPathKey) as? String }
                let gathered = note.name == .NSMetadataQueryDidFinishGathering
                MainActor.assumeIsolated {
                    guard let self else { return }
                    self.handle(gathered ? self.currentResultPaths() : paths)
                }
            })
        }
        if !query.start() {
            log.error("Spotlight query for saved screenshots did not start")
        }
    }

    private func currentResultPaths() -> [String] {
        query.disableUpdates()
        defer { query.enableUpdates() }
        return (0..<query.resultCount).compactMap {
            (query.result(at: $0) as? NSMetadataItem)?.value(forAttribute: NSMetadataItemPathKey) as? String
        }
    }

    private func handle(_ paths: [String]) {
        for path in paths where !seenPaths.contains(path) {
            seenPaths.insert(path)
            guard let capture = Self.load(path) else {
                log.error("Saved screenshot could not be read")
                continue
            }
            log.info("Caught saved screenshot \(capture.pixelWidth)x\(capture.pixelHeight)")
            onCapture?(capture)
        }
    }

    /// Reads the file and keeps it as PNG, converting if the user saves screenshots as JPEG or HEIC.
    private static func load(_ path: String) -> Capture? {
        guard let data = try? Data(contentsOf: URL(fileURLWithPath: path)),
              let rep = NSBitmapImageRep(data: data)
        else { return nil }
        let pngSignature: [UInt8] = [0x89, 0x50, 0x4E, 0x47]
        let png: Data
        if data.starts(with: pngSignature) {
            png = data
        } else if let converted = rep.representation(using: .png, properties: [:]) {
            png = converted
        } else {
            return nil
        }
        return Capture(pngData: png, pixelWidth: rep.pixelsWide, pixelHeight: rep.pixelsHigh, changeCount: nil)
    }
}
