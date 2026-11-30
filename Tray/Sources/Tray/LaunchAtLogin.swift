import Foundation
import OSLog
import ServiceManagement

enum LaunchAtLogin {
    private static let log = Logger(subsystem: "app.tray.mac", category: "login")
    private static let appliedDefaultKey = "didApplyLaunchAtLoginDefault"

    static var isEnabled: Bool {
        SMAppService.mainApp.status == .enabled
    }

    static func set(_ enabled: Bool) {
        do {
            if enabled {
                try SMAppService.mainApp.register()
            } else {
                try SMAppService.mainApp.unregister()
            }
        } catch {
            log.error("Launch at login change failed: \(error.localizedDescription, privacy: .public)")
        }
    }

    /// Launch at login is on by default. It is switched on once, the first time
    /// Tray runs from /Applications, so development builds do not register themselves.
    static func applyDefaultOnFirstLaunch() {
        let defaults = UserDefaults.standard
        guard !defaults.bool(forKey: appliedDefaultKey) else { return }
        guard Bundle.main.bundlePath.hasPrefix("/Applications/") else { return }
        set(true)
        defaults.set(true, forKey: appliedDefaultKey)
    }
}
