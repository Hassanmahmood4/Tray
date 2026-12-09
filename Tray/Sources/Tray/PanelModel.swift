import AppKit
import OSLog
import SwiftUI

enum PanelMode {
    case list, settings
}

struct UndoBatch: Identifiable {
    let id = UUID()
    let removed: [RemovedItem]

    var message: String {
        removed.count == 1 ? "Screenshot deleted" : "\(removed.count) screenshots deleted"
    }
}

struct ScrollRequest: Equatable {
    let id: UUID
    let anchor: UnitPoint?
    let token = UUID()
}

/// State and actions for the panel: selection, copy, pin, delete with Undo,
/// swipe, drag out and keyboard handling. Views read it; the controller feeds it events.
@MainActor
final class PanelModel: ObservableObject {
    static let houseSpring = Animation.spring(response: 0.3, dampingFraction: 0.8)

    @Published var mode: PanelMode = .list
    @Published var isOpen = false
    /// False for one frame while the panel opens, so rows can rise in.
    @Published var revealed = true
    /// Increments on every open; the empty state bobs on change.
    @Published private(set) var openCount = 0

    /// The highlighted row, set by hover or the arrow keys.
    @Published var selection: UUID?
    /// The newest capture, ringed in blue for about 2 seconds.
    @Published private(set) var freshID: UUID?
    @Published private(set) var copiedID: UUID?
    @Published private(set) var pulseID: UUID?
    @Published private(set) var draggingID: UUID?
    @Published private(set) var swipeID: UUID?
    @Published private(set) var swipeOffset: CGFloat = 0
    @Published private(set) var clearingIDs: Set<UUID> = []
    @Published private(set) var undoBatch: UndoBatch?
    @Published private(set) var scrollRequest: ScrollRequest?
    /// The screenshot shown in the large preview beside the panel.
    @Published private(set) var previewID: UUID?

    /// Each row's thumbnail frame in the hosting view, so the preview can grow out of it.
    var thumbnailFrames: [UUID: CGRect] = [:]
    /// Opens the preview for an item, or switches it when already open.
    var onShowPreview: ((UUID) -> Void)?
    /// Closes the preview; true sends it back into its thumbnail.
    var onHidePreview: ((UUID, Bool) -> Void)?

    /// The panel's frame in the hosting view, for telling clicks inside from outside.
    var contentFrame: CGRect = .zero
    var onClose: (() -> Void)?

    let store: Store
    let settings: Settings
    let thumbnails: ThumbnailCache
    let dragOut = DragOut()
    private let watcher: ClipboardWatcher

    private var undoTimer: Timer?
    private let log = Logger(subsystem: "app.tray.mac", category: "panel")
    private var swipeAxis: SwipeAxis = .undecided
    private var swipeTravel: CGSize = .zero
    private var swipeCandidate: UUID?
    private static let swipeThreshold: CGFloat = 90

    private enum SwipeAxis { case undecided, horizontal, vertical }

    init(store: Store, settings: Settings, watcher: ClipboardWatcher, thumbnails: ThumbnailCache) {
        self.store = store
        self.settings = settings
        self.watcher = watcher
        self.thumbnails = thumbnails
        dragOut.onEnd = { [weak self] in
            guard let self else { return }
            withAnimation(self.motion) { self.draggingID = nil }
        }
    }

    var reduceMotion: Bool {
        NSWorkspace.shared.accessibilityDisplayShouldReduceMotion
    }

    /// The house spring, or a plain fade when Reduce Motion is on.
    var motion: Animation {
        reduceMotion ? .easeInOut(duration: 0.2) : Self.houseSpring
    }

    // MARK: Open and close

    func prepareForOpen(mode: PanelMode) {
        self.mode = mode
        selection = nil
        revealed = false
        openCount += 1
        if mode == .settings { settings.refreshLaunchAtLogin() }
    }

    func didClose() {
        closePreview(animated: false)
        selection = nil
        resetSwipe()
    }

    func showSettings() {
        closePreview(animated: false)
        settings.refreshLaunchAtLogin()
        withAnimation(motion) { mode = .settings }
    }

    func showList() {
        withAnimation(motion) { mode = .list }
    }

    // MARK: Capture

    func didCapture(_ item: TrayItem) {
        freshID = item.id
        scrollRequest = ScrollRequest(id: item.id, anchor: .top)
        DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak self] in
            guard let self, self.freshID == item.id else { return }
            withAnimation(.easeOut(duration: 0.3)) { self.freshID = nil }
        }
    }

    // MARK: Preview

    /// A click on a row: opens its preview, closes it if it is the one showing,
    /// or switches the preview to it.
    func togglePreview(_ id: UUID) {
        if previewID == id {
            closePreview()
        } else {
            showPreview(id)
        }
    }

    func showPreview(_ id: UUID) {
        guard store.item(id) != nil else { return }
        previewID = id
        onShowPreview?(id)
    }

    func closePreview(animated: Bool = true) {
        guard let id = previewID else { return }
        previewID = nil
        onHidePreview?(id, animated)
    }

    // MARK: Copy and pin

    func copy(_ id: UUID) {
        guard let item = store.item(id), let data = try? Data(contentsOf: store.fileURL(for: item)) else {
            NSSound.beep()
            return
        }
        let changeCount = watcher.write(pngData: data)
        store.setChangeCount(changeCount, for: id)

        withAnimation(.easeOut(duration: 0.15)) { copiedID = id }
        DispatchQueue.main.asyncAfter(deadline: .now() + 1) { [weak self] in
            guard let self, self.copiedID == id else { return }
            withAnimation(.easeOut(duration: 0.2)) { self.copiedID = nil }
        }

        guard !reduceMotion else { return }
        withAnimation(.spring(response: 0.12, dampingFraction: 0.9)) { pulseID = id }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.12) { [weak self] in
            guard let self, self.pulseID == id else { return }
            withAnimation(Self.houseSpring) { self.pulseID = nil }
        }
    }

    func togglePin(_ id: UUID) {
        guard let item = store.item(id) else { return }
        withAnimation(motion) { store.setPinned(!item.pinned, for: id) }
    }

    func unpinAll() {
        withAnimation(motion) { store.unpinAll() }
    }

    // MARK: Delete and Undo

    func delete(_ ids: Set<UUID>) {
        guard !ids.isEmpty else { return }
        commitUndo()
        if let id = previewID, ids.contains(id) { closePreview(animated: false) }

        if let selected = selection, ids.contains(selected) {
            selection = neighbor(of: selected, skipping: ids)
        }

        var removed: [RemovedItem] = []
        withAnimation(motion) { removed = store.remove(ids: ids) }
        guard !removed.isEmpty else { return }
        log.info("Deleted \(removed.count) screenshot(s); Undo available for 5 seconds")

        for entry in removed {
            if let changeCount = entry.item.changeCount {
                watcher.clearIfCurrent(changeCount: changeCount)
            }
        }

        withAnimation(motion) { undoBatch = UndoBatch(removed: removed) }
        undoTimer?.invalidate()
        undoTimer = Timer.scheduledTimer(withTimeInterval: 5, repeats: false) { [weak self] _ in
            MainActor.assumeIsolated { self?.commitUndo(animated: true) }
        }
    }

    func undo() {
        guard let batch = undoBatch else { return }
        undoTimer?.invalidate()
        clearingIDs = []
        withAnimation(motion) {
            store.restore(batch.removed)
            undoBatch = nil
        }
    }

    /// Makes the last delete permanent and hides the Undo row.
    func commitUndo(animated: Bool = false) {
        undoTimer?.invalidate()
        undoTimer = nil
        guard let batch = undoBatch else { return }
        store.discard(batch.removed)
        thumbnails.forget(batch.removed.map(\.item.id))
        clearingIDs = []
        if animated {
            withAnimation(motion) { undoBatch = nil }
        } else {
            undoBatch = nil
        }
    }

    /// Removes every unpinned screenshot. Rows fade out from last to first, then
    /// the whole set can be brought back with Undo.
    func clearAll() {
        let targets = store.items.filter { !$0.pinned }
        guard !targets.isEmpty else { return }
        let ids = Set(targets.map(\.id))

        guard isOpen else {
            delete(ids)
            return
        }
        if mode == .settings {
            showList()
            delete(ids)
            return
        }

        clearingIDs = ids
        let lastDelay = Double(store.items.count - 1) * 0.03
        DispatchQueue.main.asyncAfter(deadline: .now() + lastDelay + 0.18) { [weak self] in
            self?.delete(ids)
        }
    }

    /// Delay for the Clear All fade, so the last row goes first.
    func clearDelay(forIndex index: Int) -> Double {
        Double(max(0, store.items.count - 1 - index)) * 0.03
    }

    private func neighbor(of id: UUID, skipping ids: Set<UUID>) -> UUID? {
        guard let index = store.items.firstIndex(where: { $0.id == id }) else { return nil }
        let remaining = store.items.enumerated().filter { !ids.contains($0.element.id) }
        return (remaining.first { $0.offset > index } ?? remaining.last)?.element.id
    }

    // MARK: Drag out

    func beginDrag(_ id: UUID) {
        guard draggingID == nil, swipeID == nil, let item = store.item(id) else { return }
        let image = thumbnails.image(for: id, url: store.fileURL(for: item))
        if dragOut.begin(item: item, fileURL: store.fileURL(for: item), image: image) {
            withAnimation(.easeOut(duration: 0.15)) { draggingID = id }
        }
    }

    var isDragging: Bool { draggingID != nil }

    // MARK: Swipe to delete

    /// Two-finger horizontal swipes on the trackpad move the hovered row. Returns
    /// true when the event was used, so it does not also scroll the list.
    func handleScroll(_ event: NSEvent) -> Bool {
        guard mode == .list, draggingID == nil else { return false }

        // Momentum after a horizontal swipe belongs to the swipe; swallow it.
        if !event.momentumPhase.isEmpty {
            return swipeAxis == .horizontal
        }
        // Mouse wheels have no phase; they only scroll.
        guard !event.phase.isEmpty else { return false }

        if event.phase.contains(.began) {
            swipeAxis = .undecided
            swipeTravel = .zero
            swipeCandidate = selection
        }
        guard let id = swipeCandidate else { return false }

        let dx = event.scrollingDeltaX * (event.isDirectionInvertedFromDevice ? 1 : -1)

        if swipeAxis == .undecided {
            swipeTravel.width += abs(event.scrollingDeltaX)
            swipeTravel.height += abs(event.scrollingDeltaY)
            if swipeTravel.width + swipeTravel.height > 6 {
                swipeAxis = swipeTravel.width > swipeTravel.height * 1.2 ? .horizontal : .vertical
            }
        }
        guard swipeAxis == .horizontal else { return false }

        if event.phase.contains(.ended) {
            finishSwipe(id)
        } else if event.phase.contains(.cancelled) {
            withAnimation(motion) { resetSwipe() }
        } else {
            swipeID = id
            selection = id
            swipeOffset += dx
        }
        return true
    }

    func swipeOffset(for id: UUID) -> CGFloat {
        swipeID == id ? swipeOffset : 0
    }

    private func finishSwipe(_ id: UUID) {
        guard swipeID == id, abs(swipeOffset) > Self.swipeThreshold else {
            withAnimation(motion) { resetSwipe() }
            return
        }
        let direction: CGFloat = swipeOffset > 0 ? 1 : -1
        withAnimation(.easeOut(duration: 0.16)) { swipeOffset = direction * 380 }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.15) { [weak self] in
            guard let self else { return }
            self.delete([id])
            self.resetSwipe()
        }
    }

    private func resetSwipe() {
        swipeID = nil
        swipeOffset = 0
        swipeCandidate = nil
    }

    // MARK: Keyboard

    /// Returns true when the key was handled.
    func handleKey(_ event: NSEvent) -> Bool {
        let flags = event.modifierFlags.intersection([.command, .option, .control, .shift])
        let key = event.charactersIgnoringModifiers?.lowercased() ?? ""

        if event.keyCode == 53 { // Esc
            if previewID != nil {
                closePreview()
            } else if mode == .settings { showList() } else { onClose?() }
            return true
        }

        if flags == .command {
            switch key {
            case "z":
                guard undoBatch != nil else { return false }
                undo()
                return true
            case "c":
                guard mode == .list, let id = selection else { return false }
                copy(id)
                return true
            case ",":
                showSettings()
                return true
            case "w":
                onClose?()
                return true
            default:
                return false
            }
        }

        guard mode == .list, flags.isEmpty else { return false }

        switch event.keyCode {
        case 125: // Down
            moveSelection(by: 1)
            return true
        case 126: // Up
            moveSelection(by: -1)
            return true
        case 51, 117: // Delete, Forward Delete
            if let id = selection { delete([id]) }
            return true
        case 36, 76: // Return, Enter
            if let id = selection { copy(id) }
            return true
        case 49: // Space, like Quick Look in Finder
            if previewID != nil {
                closePreview()
            } else if let id = selection {
                showPreview(id)
            }
            return true
        default:
            break
        }

        if key == "p", let id = selection {
            togglePin(id)
            return true
        }
        return false
    }

    private func moveSelection(by step: Int) {
        let items = store.items
        guard !items.isEmpty else { return }
        let current = selection.flatMap { id in items.firstIndex { $0.id == id } }
        let next: Int
        if let current {
            next = min(max(current + step, 0), items.count - 1)
        } else {
            next = step > 0 ? 0 : items.count - 1
        }
        selection = items[next].id
        scrollRequest = ScrollRequest(id: items[next].id, anchor: nil)
        // With the preview open, the arrows page through screenshots.
        if previewID != nil, previewID != items[next].id { showPreview(items[next].id) }
    }
}
