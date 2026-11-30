import SwiftUI

/// Shown in place of the list. Back or Esc returns.
struct SettingsView: View {
    @ObservedObject var model: PanelModel
    @ObservedObject var settings: Settings
    @ObservedObject var store: Store

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 8) {
                IconButton(symbol: "chevron.left", label: "Back", filled: false) {
                    model.showList()
                }
                Text("Settings")
                    .font(.system(size: 14, weight: .semibold))
                Spacer(minLength: 0)
            }
            .padding(.leading, 8)
            .padding(.trailing, 10)
            .frame(height: 40)

            VStack(spacing: 0) {
                row("Keep the last") {
                    Picker("Keep the last", selection: $settings.historyLimit) {
                        ForEach(Settings.limitOptions, id: \.self) { limit in
                            Text("\(limit) screenshots").tag(limit)
                        }
                    }
                }
                row("Remove old screenshots") {
                    Picker("Remove old screenshots", selection: $settings.cleanup) {
                        ForEach(CleanupInterval.allCases) { interval in
                            Text(interval.title).tag(interval)
                        }
                    }
                }
                row("Launch at login") {
                    Toggle("Launch at login", isOn: Binding(
                        get: { settings.launchAtLogin },
                        set: { settings.setLaunchAtLogin($0) }
                    ))
                    .toggleStyle(.switch)
                    .controlSize(.mini)
                }
            }
            .padding(.horizontal, 6)

            Text("Pinned screenshots never drop off.")
                .font(.system(size: 11))
                .foregroundStyle(.secondary)
                .padding(.horizontal, 14)
                .padding(.top, 2)

            HStack(spacing: 6) {
                TextButton("Unpin All") { model.unpinAll() }
                    .disabled(!store.items.contains { $0.pinned })
                TextButton("Clear All") { model.clearAll() }
                    .disabled(!store.items.contains { !$0.pinned })
                    .help("Removes all screenshots except pinned ones")
                Spacer(minLength: 0)
                TextButton("Quit Tray") { NSApp.terminate(nil) }
            }
            .padding(.horizontal, 14)
            .padding(.top, 14)
            .padding(.bottom, 12)
        }
    }

    private func row<Control: View>(_ title: String, @ViewBuilder control: () -> Control) -> some View {
        HStack {
            Text(title)
                .font(.system(size: 13))
            Spacer(minLength: 8)
            control()
                .labelsHidden()
                .pickerStyle(.menu)
                .controlSize(.small)
                .fixedSize()
        }
        .padding(.horizontal, 8)
        .frame(height: 34)
    }
}
