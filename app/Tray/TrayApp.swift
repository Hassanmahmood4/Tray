import SwiftUI
import AppKit

@main
struct TrayApp: App {
    @NSApplicationDelegateAdaptor(AppDelegate.self) private var appDelegate

    var body: some Scene {
        // Menu bar only: no main window. Settings is filled in at build step 10.
        Settings { EmptyView() }
    }
}

final class AppDelegate: NSObject, NSApplicationDelegate {
    private var statusItem: NSStatusItem!
    private let watcher = ClipboardWatcher()

    func applicationDidFinishLaunching(_ notification: Notification) {
        setUpStatusItem()

        watcher.onImage = { image, changeCount in
            let size = image.pixelSize
            NSLog("Tray captured image %d x %d (changeCount %d)", size.width, size.height, changeCount)
        }
        watcher.start()
    }

    // MARK: - Status item

    private func setUpStatusItem() {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        guard let button = statusItem.button else { return }

        let image = NSImage(systemSymbolName: "tray.full", accessibilityDescription: "Tray")
        image?.isTemplate = true
        button.image = image
        button.target = self
        button.action = #selector(statusItemClicked(_:))
        button.sendAction(on: [.leftMouseUp, .rightMouseUp])
    }

    @objc private func statusItemClicked(_ sender: NSStatusBarButton) {
        guard let event = NSApp.currentEvent else { return }
        if event.type == .rightMouseUp {
            showContextMenu()
        } else {
            // Left click toggles the panel. The panel is added at build step 4.
            NSLog("Tray icon left-clicked")
        }
    }

    private func showContextMenu() {
        let menu = NSMenu()
        menu.addItem(withTitle: "Quit Tray", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        statusItem.menu = menu
        statusItem.button?.performClick(nil)
        // Detach so the next left click reaches statusItemClicked again.
        statusItem.menu = nil
    }
}

extension NSImage {
    /// Size in pixels rather than points, read from the best bitmap representation.
    var pixelSize: (width: Int, height: Int) {
        if let rep = representations.max(by: { $0.pixelsWide < $1.pixelsWide }), rep.pixelsWide > 0 {
            return (rep.pixelsWide, rep.pixelsHigh)
        }
        return (Int(size.width), Int(size.height))
    }
}
