import AppKit
import OSLog

/// Screenshots on disk: one PNG per item plus `index.json`, in
/// ~/Library/Application Support/Tray/ (inside the container when sandboxed).
@MainActor
final class Store: ObservableObject {
    /// Newest first.
    @Published private(set) var items: [TrayItem] = []

    let directory: URL
    private let indexURL: URL
    private let settings: Settings
    /// False when index.json exists but could not be decoded. Saving is then
    /// skipped so the original index is not overwritten.
    private var indexReadable = true
    private let log = Logger(subsystem: "app.tray.mac", category: "store")

    init(settings: Settings) {
        self.settings = settings
        let fm = FileManager.default
        let base = (try? fm.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true))
            ?? fm.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support", isDirectory: true)
        directory = base.appendingPathComponent("Tray", isDirectory: true)
        indexURL = directory.appendingPathComponent("index.json")
        try? fm.createDirectory(at: directory, withIntermediateDirectories: true)
        load()
    }

    func fileURL(for item: TrayItem) -> URL {
        directory.appendingPathComponent(item.fileName)
    }

    func item(_ id: UUID) -> TrayItem? {
        items.first { $0.id == id }
    }

    // MARK: Adding

    @discardableResult
    func add(_ capture: Capture) -> TrayItem? {
        let id = UUID()
        let fileName = id.uuidString + ".png"
        do {
            try capture.pngData.write(to: directory.appendingPathComponent(fileName), options: .atomic)
        } catch {
            log.error("Could not save screenshot: \(error.localizedDescription, privacy: .public)")
            return nil
        }
        var item = TrayItem(
            id: id,
            fileName: fileName,
            createdAt: Date(),
            pixelWidth: capture.pixelWidth,
            pixelHeight: capture.pixelHeight,
            pinned: false
        )
        item.changeCount = capture.changeCount
        items.insert(item, at: 0)
        trim()
        save()
        return item
    }

    // MARK: Limits

    /// Drops the oldest unpinned screenshots beyond the history limit. Not undoable.
    func applyLimit() {
        if trim() { save() }
    }

    @discardableResult
    private func trim() -> Bool {
        var unpinned = 0
        var dropped: [TrayItem] = []
        for item in items where !item.pinned {
            unpinned += 1
            if unpinned > settings.historyLimit { dropped.append(item) }
        }
        return dropPermanently(dropped)
    }

    /// Removes unpinned screenshots older than the auto-cleanup interval. Not undoable.
    func applyCleanup(now: Date = Date()) {
        guard let maxAge = settings.cleanup.maxAge else { return }
        let old = items.filter { !$0.pinned && now.timeIntervalSince($0.createdAt) > maxAge }
        if dropPermanently(old) { save() }
    }

    private func dropPermanently(_ dropped: [TrayItem]) -> Bool {
        guard !dropped.isEmpty else { return false }
        let ids = Set(dropped.map(\.id))
        items.removeAll { ids.contains($0.id) }
        deleteFiles(dropped)
        log.info("Dropped \(dropped.count) old screenshot(s)")
        return true
    }

    // MARK: Delete and Undo

    /// Takes items out of the list but keeps their files so Undo can restore them.
    /// Call `discard` once Undo is no longer offered.
    func remove(ids: Set<UUID>) -> [RemovedItem] {
        let removed = items.enumerated()
            .filter { ids.contains($0.element.id) }
            .map { RemovedItem(item: $0.element, index: $0.offset) }
        guard !removed.isEmpty else { return [] }
        items.removeAll { ids.contains($0.id) }
        save()
        return removed
    }

    func restore(_ removed: [RemovedItem]) {
        for entry in removed.sorted(by: { $0.index < $1.index }) {
            items.insert(entry.item, at: min(entry.index, items.count))
        }
        save()
    }

    func discard(_ removed: [RemovedItem]) {
        deleteFiles(removed.map(\.item))
    }

    // MARK: Pinning and clipboard state

    func setPinned(_ pinned: Bool, for id: UUID) {
        guard let index = items.firstIndex(where: { $0.id == id }) else { return }
        items[index].pinned = pinned
        if !pinned { trim() }
        save()
    }

    func unpinAll() {
        for index in items.indices { items[index].pinned = false }
        trim()
        save()
    }

    func setChangeCount(_ changeCount: Int, for id: UUID) {
        guard let index = items.firstIndex(where: { $0.id == id }) else { return }
        items[index].changeCount = changeCount
    }

    // MARK: Disk

    private func load() {
        let fm = FileManager.default
        var loaded: [TrayItem] = []
        if let data = try? Data(contentsOf: indexURL) {
            let decoder = JSONDecoder()
            decoder.dateDecodingStrategy = .iso8601
            do {
                loaded = try decoder.decode([TrayItem].self, from: data)
            } catch {
                // Leave the files and the index alone rather than lose screenshots.
                log.error("Could not read index: \(error.localizedDescription, privacy: .public)")
                indexReadable = false
                return
            }
        }
        items = loaded.filter { fm.fileExists(atPath: fileURL(for: $0).path) }
        removeOrphanFiles()
        trim()
        applyCleanup()
        save()
        log.info("Loaded \(self.items.count) screenshot(s) from \(self.directory.path, privacy: .public)")
    }

    /// Deletes PNGs that are not in the index, such as files left pending
    /// for Undo when the app quit.
    private func removeOrphanFiles() {
        let fm = FileManager.default
        let known = Set(items.map(\.fileName))
        let files = (try? fm.contentsOfDirectory(atPath: directory.path)) ?? []
        for name in files where name.hasSuffix(".png") && !known.contains(name) {
            try? fm.removeItem(at: directory.appendingPathComponent(name))
        }
    }

    private func deleteFiles(_ removed: [TrayItem]) {
        for item in removed {
            try? FileManager.default.removeItem(at: fileURL(for: item))
        }
    }

    private func save() {
        guard indexReadable else { return }
        let encoder = JSONEncoder()
        encoder.dateEncodingStrategy = .iso8601
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
        do {
            try encoder.encode(items).write(to: indexURL, options: .atomic)
        } catch {
            log.error("Could not write index: \(error.localizedDescription, privacy: .public)")
        }
    }
}
