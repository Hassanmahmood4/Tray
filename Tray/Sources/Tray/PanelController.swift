import AppKit
import OSLog
import SwiftUI

/// Borderless, non-activating panel: it takes key events without pulling focus
/// away from the app the user is working in.
final class TrayPanel: NSPanel {
    override var canBecomeKey: Bool { true }
    override var canBecomeMain: Bool { false }
}

/// Owns the panel window: placement under the icon, open and close, and the
/// event monitors for outside clicks, keys and trackpad swipes.
@MainActor
final class PanelController {
    private let panel: TrayPanel
    private let hostingView: NSHostingView<PanelView>
    private let model: PanelModel
    private let status: StatusItemController
    private let preview = PreviewController()
    private let store: Store

    private var monitors: [Any] = []
    private var workspaceObserver: NSObjectProtocol?
    private var closeWorkItem: DispatchWorkItem?

    private(set) var isVisible = false

    init(model: PanelModel, store: Store, settings: Settings, thumbnails: ThumbnailCache, status: StatusItemController) {
        self.model = model
        self.status = status
        self.store = store

        let size = Self.windowSize
        panel = TrayPanel(
            contentRect: NSRect(origin: .zero, size: size),
            styleMask: [.borderless, .nonactivatingPanel],
            backing: .buffered,
            defer: true
        )
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = false // drawn by SwiftUI so it follows the animated shape
        // isFloatingPanel resets the level, so it goes first.
        panel.isFloatingPanel = true
        panel.level = .popUpMenu
        panel.hidesOnDeactivate = false
        panel.isMovable = false
        panel.animationBehavior = .none
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .transient, .ignoresCycle]
        panel.isReleasedWhenClosed = false

        hostingView = NSHostingView(rootView: PanelView(model: model, store: store, settings: settings, thumbnails: thumbnails))
        hostingView.sizingOptions = []
        hostingView.frame = NSRect(origin: .zero, size: size)
        panel.contentView = hostingView

        model.dragOut.hostView = hostingView
        model.onClose = { [weak self] in self?.close() }
        model.onShowPreview = { [weak self] id in self?.showPreview(id) }
        model.onHidePreview = { [weak self] id, animated in
            guard let self else { return }
            self.preview.close(thumbnail: animated ? self.thumbnailOnScreen(id) : nil, reduceMotion: self.model.reduceMotion)
        }
        preview.onClick = { [weak model] in model?.closePreview() }

        // Switching apps closes the panel, like a menu.
        workspaceObserver = NSWorkspace.shared.notificationCenter.addObserver(
            forName: NSWorkspace.didActivateApplicationNotification, object: nil, queue: .main
        ) { [weak self] _ in
            MainActor.assumeIsolated {
                guard let self, self.isVisible, !self.model.isDragging else { return }
                self.close()
            }
        }
    }

    private static var windowSize: NSSize {
        NSSize(width: PanelView.width + PanelView.margin * 2, height: PanelView.maxHeight + PanelView.margin * 2)
    }

    func toggle() {
        isVisible ? close() : show(mode: .list)
    }

    func show(mode: PanelMode) {
        if isVisible {
            mode == .settings ? model.showSettings() : model.showList()
            return
        }
        closeWorkItem?.cancel()
        position()
        isVisible = true
        model.prepareForOpen(mode: mode)
        panel.orderFrontRegardless()
        panel.makeKey()
        status.setHighlighted(true)
        installMonitors()

        DispatchQueue.main.async { [self] in
            let open: Animation = model.reduceMotion ? .easeOut(duration: 0.2) : .spring(response: 0.25, dampingFraction: 0.86)
            withAnimation(open) { model.isOpen = true }
            model.revealed = true
        }
    }

    func close() {
        guard isVisible else { return }
        isVisible = false
        removeMonitors()
        status.setHighlighted(false)
        model.didClose()
        withAnimation(.easeIn(duration: 0.15)) { model.isOpen = false }

        let work = DispatchWorkItem { [weak self] in
            guard let self, !self.isVisible else { return }
            self.panel.orderOut(nil)
        }
        closeWorkItem = work
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.16, execute: work)
    }

    // MARK: Preview

    private func showPreview(_ id: UUID) {
        guard let item = store.item(id), let screen = panel.screen ?? NSScreen.main else { return }
        let panelFrame = panel.convertToScreen(hostingView.convert(model.contentFrame, to: nil))
        preview.show(
            item: item,
            fileURL: store.fileURL(for: item),
            thumbnail: thumbnailOnScreen(id),
            panel: panelFrame,
            screen: screen,
            reduceMotion: model.reduceMotion
        )
    }

    /// The row's thumbnail in screen coordinates, or nil when it is scrolled out of view.
    private func thumbnailOnScreen(_ id: UUID) -> NSRect? {
        guard isVisible, let frame = model.thumbnailFrames[id] else { return nil }
        let content = model.contentFrame
        let listTop = content.minY + PanelView.headerHeight - 1
        let listBottom = content.maxY - (model.undoBatch == nil ? 0 : PanelView.undoHeight)
        guard frame.minY >= listTop, frame.maxY <= listBottom + 1 else { return nil }
        return panel.convertToScreen(hostingView.convert(frame, to: nil))
    }

    /// Places the panel's top-left just under the icon, kept inside the screen.
    private func position() {
        guard let iconFrame = status.buttonFrameOnScreen,
              let screen = status.screen ?? NSScreen.main
        else { return }
        let visible = screen.visibleFrame
        let margin = PanelView.margin
        var size = Self.windowSize
        size.height = min(size.height, visible.height + margin)

        var panelX = iconFrame.minX - 6
        panelX = min(max(panelX, visible.minX + 6), visible.maxX - 6 - PanelView.width)
        let panelTop = iconFrame.minY - 5

        let origin = NSPoint(x: panelX - margin, y: panelTop + margin - size.height)
        panel.setFrame(NSRect(origin: origin, size: size), display: false)
    }

    #if DEBUG
    /// Posts a real mouse down and up at a point in the panel window, then logs what happened.
    func debugClick(atTopLeft point: CGPoint) {
        let location = NSPoint(x: point.x, y: panel.frame.height - point.y)
        let log = Logger(subsystem: "app.tray.mac", category: "debug")
        log.info("Debug click at \(point.x), \(point.y); panel key=\(self.panel.isKeyWindow) contentFrame=\(String(describing: self.model.contentFrame), privacy: .public)")
        for type in [NSEvent.EventType.leftMouseDown, .leftMouseUp] {
            if let event = NSEvent.mouseEvent(with: type, location: location, modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime,
                                              windowNumber: panel.windowNumber, context: nil, eventNumber: 0, clickCount: 1, pressure: type == .leftMouseDown ? 1 : 0) {
                NSApp.postEvent(event, atStart: false)
            }
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { [weak self] in
            guard let self else { return }
            log.info("After debug click: visible=\(self.isVisible) mode=\(String(describing: self.model.mode), privacy: .public)")
        }
    }
    #endif

    // MARK: Event monitors

    private func installMonitors() {
        removeMonitors()

        // Clicks in other apps close the panel.
        if let global = NSEvent.addGlobalMonitorForEvents(matching: [.leftMouseDown, .rightMouseDown, .otherMouseDown], handler: { [weak self] _ in
            MainActor.assumeIsolated { self?.close() }
        }) {
            monitors.append(global)
        }

        // Clicks on the transparent part of the window, outside the panel, close it too.
        if let clicks = NSEvent.addLocalMonitorForEvents(matching: [.leftMouseDown, .rightMouseDown], handler: { [weak self] event in
            let outside = MainActor.assumeIsolated { () -> Bool in
                guard let self, event.window === self.panel else { return false }
                let point = self.hostingView.convert(event.locationInWindow, from: nil)
                // Until the panel has reported its frame, never treat a click as outside.
                let frame = self.model.contentFrame
                guard !frame.isEmpty, !frame.contains(point) else { return false }
                self.close()
                return true
            }
            return outside ? nil : event
        }) {
            monitors.append(clicks)
        }

        if let keys = NSEvent.addLocalMonitorForEvents(matching: .keyDown, handler: { [weak self] event in
            let handled = MainActor.assumeIsolated { () -> Bool in
                guard let self, self.panel.isKeyWindow else { return false }
                return self.model.handleKey(event)
            }
            return handled ? nil : event
        }) {
            monitors.append(keys)
        }

        if let scroll = NSEvent.addLocalMonitorForEvents(matching: .scrollWheel, handler: { [weak self] event in
            let handled = MainActor.assumeIsolated { () -> Bool in
                guard let self, event.window === self.panel else { return false }
                return self.model.handleScroll(event)
            }
            return handled ? nil : event
        }) {
            monitors.append(scroll)
        }
    }

    private func removeMonitors() {
        monitors.forEach(NSEvent.removeMonitor)
        monitors.removeAll()
    }
}
