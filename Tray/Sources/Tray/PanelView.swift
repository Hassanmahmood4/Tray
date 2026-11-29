import SwiftUI

private struct PanelFrameKey: PreferenceKey {
    static let defaultValue: CGRect = .zero
    static func reduce(value: inout CGRect, nextValue: () -> CGRect) { value = nextValue() }
}

/// The whole panel. It sits at the top of a taller transparent window, so it can
/// grow and shrink with animation while its top stays under the menu bar icon.
struct PanelView: View {
    @ObservedObject var model: PanelModel
    @ObservedObject var store: Store
    @ObservedObject var settings: Settings
    @ObservedObject var thumbnails: ThumbnailCache
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    static let width: CGFloat = 340
    /// Room around the panel for its shadow.
    static let margin: CGFloat = 24
    static let rowSpacing: CGFloat = 2
    static let headerHeight: CGFloat = 40
    static let undoHeight: CGFloat = 40
    /// About five and a half rows, so the cut-off row shows there is more.
    static let visibleRows: CGFloat = 5.5
    static let maxHeight: CGFloat = headerHeight + visibleRows * (RowView.height + rowSpacing) + undoHeight + 8

    var body: some View {
        Group {
            switch model.mode {
            case .list:
                listContent.transition(.opacity)
            case .settings:
                SettingsView(model: model, settings: settings, store: store).transition(.opacity)
            }
        }
        .frame(width: Self.width)
        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
        .background(MenuMaterial(cornerRadius: 12))
        // The menu's double edge: a light inner hairline and a dark outer line.
        .overlay(
            RoundedRectangle(cornerRadius: 11.5, style: .continuous)
                .strokeBorder(Color.white.opacity(0.14), lineWidth: 0.5)
                .padding(0.5)
        )
        .overlay(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .strokeBorder(Color.black.opacity(0.28), lineWidth: 0.5)
        )
        .background(
            GeometryReader { proxy in
                Color.clear.preference(key: PanelFrameKey.self, value: proxy.frame(in: .global))
            }
        )
        .compositingGroup()
        .shadow(color: .black.opacity(0.24), radius: 14, x: 0, y: 8)
        .scaleEffect(model.isOpen || reduceMotion ? 1 : 0.96, anchor: .top)
        .opacity(model.isOpen ? 1 : 0)
        .padding(Self.margin)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .onPreferenceChange(PanelFrameKey.self) { frame in
            model.contentFrame = frame
        }
    }

    // MARK: List mode

    private var listContent: some View {
        VStack(spacing: 0) {
            header
            if store.items.isEmpty {
                EmptyStateView(openCount: model.openCount)
                    .transition(.opacity)
            } else {
                list
            }
            if let batch = model.undoBatch {
                undoRow(batch)
                    .transition(reduceMotion ? .opacity : .move(edge: .bottom).combined(with: .opacity))
            }
        }
    }

    private var countText: String {
        let count = store.items.count
        return count == 1 ? "1 screenshot" : "\(count) screenshots"
    }

    private var header: some View {
        HStack(spacing: 8) {
            HStack(alignment: .firstTextBaseline, spacing: 6) {
                Text("Tray")
                    .font(.system(size: 14, weight: .semibold))
                if !store.items.isEmpty {
                    Text(countText)
                        .font(.system(size: 12))
                        .foregroundStyle(.secondary)
                        .contentTransition(.numericText())
                }
            }
            Spacer(minLength: 0)
            if store.items.contains(where: { !$0.pinned }) {
                TextButton("Clear") { model.clearAll() }
                    .help("Removes all screenshots except pinned ones")
                    .transition(.opacity)
            }
            IconButton(symbol: "gearshape", label: "Settings", filled: false) {
                model.showSettings()
            }
        }
        .padding(.leading, 14)
        .padding(.trailing, 8)
        .frame(height: Self.headerHeight)
    }

    private var listHeight: CGFloat {
        let count = CGFloat(store.items.count)
        let stride = RowView.height + Self.rowSpacing
        if count > Self.visibleRows { return Self.visibleRows * stride }
        return count * stride - Self.rowSpacing + 6
    }

    private var list: some View {
        ScrollViewReader { proxy in
            ScrollView(.vertical) {
                VStack(spacing: Self.rowSpacing) {
                    ForEach(Array(store.items.enumerated()), id: \.element.id) { index, item in
                        RowView(
                            item: item,
                            index: index,
                            fileURL: store.fileURL(for: item),
                            model: model,
                            thumbnails: thumbnails
                        )
                        .id(item.id)
                        .transition(
                            reduceMotion
                                ? .opacity
                                : .asymmetric(insertion: .move(edge: .top).combined(with: .opacity), removal: .opacity)
                        )
                    }
                }
                .padding(.horizontal, 6)
                .padding(.bottom, 6)
            }
            .scrollIndicators(.automatic)
            .frame(height: listHeight)
            .onChange(of: model.scrollRequest) { _, request in
                guard let request else { return }
                withAnimation(model.motion) {
                    proxy.scrollTo(request.id, anchor: request.anchor)
                }
            }
        }
    }

    private func undoRow(_ batch: UndoBatch) -> some View {
        HStack(spacing: 8) {
            Text(batch.message)
                .font(.system(size: 12))
                .foregroundStyle(.secondary)
            Spacer(minLength: 0)
            TextButton("Undo") { model.undo() }
                .help("Undo (Command-Z)")
        }
        .padding(.leading, 14)
        .padding(.trailing, 10)
        .frame(height: Self.undoHeight)
    }
}
