import AppKit
import Combine
import SwiftUI

@MainActor
final class AppDelegate: NSObject, NSApplicationDelegate {
    private var settings: Settings!
    private var store: Store!
    private var watcher: ClipboardWatcher!
    private var fileWatcher: ScreenCaptureWatcher!
    private var thumbnails: ThumbnailCache!
    private var model: PanelModel!
    private var status: StatusItemController!
    private var panel: PanelController!

    private var subscriptions = Set<AnyCancellable>()
    private var cleanupTimer: Timer?
    /// Recent captures by source, so one screenshot that reaches Tray both from the
    /// clipboard and as a saved file is only kept once.
    private var recentCaptures: [(date: Date, width: Int, height: Int, fromFile: Bool)] = []

    func applicationDidFinishLaunching(_ notification: Notification) {
        settings = Settings()
        store = Store(settings: settings)
        watcher = ClipboardWatcher()
        thumbnails = ThumbnailCache()
        model = PanelModel(store: store, settings: settings, watcher: watcher, thumbnails: thumbnails)
        status = StatusItemController()
        panel = PanelController(model: model, store: store, settings: settings, thumbnails: thumbnails, status: status)

        status.onToggle = { [weak self] in self?.panel.toggle() }
        status.onSettings = { [weak self] in self?.panel.show(mode: .settings) }
        status.onClearAll = { [weak self] in self?.model.clearAll() }

        watcher.onCapture = { [weak self] capture in self?.handle(capture, fromFile: false) }
        watcher.start()

        fileWatcher = ScreenCaptureWatcher()
        fileWatcher.onCapture = { [weak self] capture in self?.handle(capture, fromFile: true) }
        fileWatcher.start()

        // @Published publishes before the new value is stored, so apply on the next turn.
        settings.$historyLimit.dropFirst().removeDuplicates().sink { [weak self] _ in
            DispatchQueue.main.async {
                guard let self else { return }
                withAnimation(self.model.motion) { self.store.applyLimit() }
            }
        }.store(in: &subscriptions)
        settings.$cleanup.dropFirst().removeDuplicates().sink { [weak self] _ in
            DispatchQueue.main.async {
                guard let self else { return }
                withAnimation(self.model.motion) { self.store.applyCleanup() }
            }
        }.store(in: &subscriptions)

        let cleanup = Timer(timeInterval: 15 * 60, repeats: true) { [weak self] _ in
            MainActor.assumeIsolated { self?.store.applyCleanup() }
        }
        cleanup.tolerance = 60
        RunLoop.main.add(cleanup, forMode: .common)
        cleanupTimer = cleanup

        LaunchAtLogin.applyDefaultOnFirstLaunch()
        settings.refreshLaunchAtLogin()

        #if DEBUG
        // Development aid: `open build/Tray.app --args -TrayOpenPanel list|settings`
        if let mode = UserDefaults.standard.string(forKey: "TrayOpenPanel") {
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { [weak self] in
                self?.panel.show(mode: mode == "settings" ? .settings : .list)
            }
        }
        // Development aid: `-TrayDebugClick x,y` clicks that point (top-left of the
        // panel window, in points) after the panel opens, through the normal event path.
        // Several points separated by semicolons are clicked about a second apart.
        if let spec = UserDefaults.standard.string(forKey: "TrayDebugClick") {
            for (index, point) in spec.split(separator: ";").enumerated() {
                let parts = point.split(separator: ",").compactMap { Double($0) }
                guard parts.count == 2 else { continue }
                DispatchQueue.main.asyncAfter(deadline: .now() + 1.2 + Double(index) * 1.2) { [weak self] in
                    self?.panel.debugClick(atTopLeft: CGPoint(x: parts[0], y: parts[1]))
                }
            }
        }
        #endif
    }

    func applicationWillTerminate(_ notification: Notification) {
        model?.commitUndo()
    }

    private func handle(_ capture: Capture, fromFile: Bool) {
        let now = Date()
        recentCaptures.removeAll { now.timeIntervalSince($0.date) > 5 }
        let duplicate = recentCaptures.contains {
            $0.fromFile != fromFile && $0.width == capture.pixelWidth && $0.height == capture.pixelHeight
        }
        recentCaptures.append((now, capture.pixelWidth, capture.pixelHeight, fromFile))
        guard !duplicate else { return }

        var added: TrayItem?
        withAnimation(model.motion) { added = store.add(capture) }
        guard let item = added else { return }
        thumbnails.prime(item.id, pngData: capture.pngData)
        status.playDrop()
        model.didCapture(item)
    }
}
