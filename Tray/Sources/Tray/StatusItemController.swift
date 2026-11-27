import AppKit

/// The menu bar icon. Left-click toggles the panel; right-click shows a small menu.
@MainActor
final class StatusItemController: NSObject {
    var onToggle: (() -> Void)?
    var onSettings: (() -> Void)?
    var onClearAll: (() -> Void)?

    private let statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)

    override init() {
        super.init()
        guard let button = statusItem.button else { return }
        let config = NSImage.SymbolConfiguration(pointSize: 14, weight: .regular)
        let image = NSImage(systemSymbolName: "tray.full", accessibilityDescription: "Tray")?
            .withSymbolConfiguration(config)
        image?.isTemplate = true
        button.image = image
        button.target = self
        button.action = #selector(clicked)
        button.sendAction(on: [.leftMouseDown, .rightMouseUp])
        button.setAccessibilityLabel("Tray")
        button.setAccessibilityHelp("Shows your recent screenshots")
        button.wantsLayer = true
    }

    /// The icon's frame in screen coordinates, used to place the panel under it.
    var buttonFrameOnScreen: NSRect? {
        guard let button = statusItem.button, let window = button.window else { return nil }
        return window.convertToScreen(button.convert(button.bounds, to: nil))
    }

    var screen: NSScreen? {
        statusItem.button?.window?.screen
    }

    func setHighlighted(_ highlighted: Bool) {
        statusItem.button?.highlight(highlighted)
    }

    @objc private func clicked() {
        let event = NSApp.currentEvent
        if event?.type == .rightMouseUp || event?.modifierFlags.contains(.control) == true {
            showMenu()
        } else {
            onToggle?()
        }
    }

    private func showMenu() {
        let menu = NSMenu()
        menu.addItem(withTitle: "Settings…", action: #selector(openSettings), keyEquivalent: ",").target = self
        menu.addItem(withTitle: "Clear All", action: #selector(clearAll), keyEquivalent: "").target = self
        menu.addItem(.separator())
        menu.addItem(withTitle: "Quit Tray", action: #selector(quit), keyEquivalent: "q").target = self
        statusItem.menu = menu
        statusItem.button?.performClick(nil)
        statusItem.menu = nil
    }

    @objc private func openSettings() { onSettings?() }
    @objc private func clearAll() { onClearAll?() }
    @objc private func quit() { NSApp.terminate(nil) }

    /// A screenshot was caught: the icon drops about 2pt and springs back.
    func playDrop() {
        guard let button = statusItem.button, let layer = button.layer else { return }
        if NSWorkspace.shared.accessibilityDisplayShouldReduceMotion {
            let fade = CAKeyframeAnimation(keyPath: "opacity")
            fade.values = [1, 0.45, 1]
            fade.duration = 0.3
            layer.add(fade, forKey: "drop")
            return
        }
        // The layer moves in its superlayer's space; "down" depends on whether that is flipped.
        let down: CGFloat = (button.superview?.isFlipped ?? false) ? 2 : -2

        let drop = CABasicAnimation(keyPath: "transform.translation.y")
        drop.fromValue = 0
        drop.toValue = down
        drop.duration = 0.08
        drop.timingFunction = CAMediaTimingFunction(name: .easeOut)

        let settle = CASpringAnimation(keyPath: "transform.translation.y")
        settle.fromValue = down
        settle.toValue = 0
        settle.mass = 1
        settle.stiffness = 500
        settle.damping = 18
        settle.beginTime = 0.08
        settle.duration = 0.3
        settle.fillMode = .backwards

        let group = CAAnimationGroup()
        group.animations = [drop, settle]
        group.duration = 0.38
        layer.add(group, forKey: "drop")
    }
}
