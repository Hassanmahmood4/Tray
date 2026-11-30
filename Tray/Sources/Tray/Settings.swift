import Foundation

enum CleanupInterval: String, CaseIterable, Identifiable {
    case never, day, week

    var id: String { rawValue }

    var title: String {
        switch self {
        case .never: "Never"
        case .day: "After 1 day"
        case .week: "After 1 week"
        }
    }

    var maxAge: TimeInterval? {
        switch self {
        case .never: nil
        case .day: 24 * 60 * 60
        case .week: 7 * 24 * 60 * 60
        }
    }
}

@MainActor
final class Settings: ObservableObject {
    static let limitOptions = [10, 20, 50]
    static let defaultLimit = 20

    private enum Keys {
        static let historyLimit = "historyLimit"
        static let cleanup = "cleanupInterval"
    }

    private let defaults = UserDefaults.standard

    /// How many unpinned screenshots to keep. Pinned ones never count against it.
    @Published var historyLimit: Int {
        didSet { defaults.set(historyLimit, forKey: Keys.historyLimit) }
    }

    @Published var cleanup: CleanupInterval {
        didSet { defaults.set(cleanup.rawValue, forKey: Keys.cleanup) }
    }

    /// Mirrors `SMAppService.mainApp.status`; the system is the source of truth.
    @Published private(set) var launchAtLogin: Bool

    init() {
        let storedLimit = defaults.integer(forKey: Keys.historyLimit)
        historyLimit = Self.limitOptions.contains(storedLimit) ? storedLimit : Self.defaultLimit
        cleanup = CleanupInterval(rawValue: defaults.string(forKey: Keys.cleanup) ?? "") ?? .never
        launchAtLogin = LaunchAtLogin.isEnabled
    }

    func setLaunchAtLogin(_ enabled: Bool) {
        LaunchAtLogin.set(enabled)
        launchAtLogin = LaunchAtLogin.isEnabled
    }

    func refreshLaunchAtLogin() {
        launchAtLogin = LaunchAtLogin.isEnabled
    }
}
