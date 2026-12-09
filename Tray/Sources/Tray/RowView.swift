import SwiftUI

/// One screenshot in the list: thumbnail, time taken and pixel size, with Pin,
/// Copy and Delete shown on hover.
struct RowView: View {
    let item: TrayItem
    let index: Int
    let fileURL: URL
    @ObservedObject var model: PanelModel
    @ObservedObject var thumbnails: ThumbnailCache
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    static let height: CGFloat = 64

    private var isSelected: Bool { model.selection == item.id }
    private var isPreviewed: Bool { model.previewID == item.id }
    private var isFresh: Bool { model.freshID == item.id }
    private var isDragging: Bool { model.draggingID == item.id }
    private var isClearing: Bool { model.clearingIDs.contains(item.id) }
    private var swipeOffset: CGFloat { model.swipeOffset(for: item.id) }
    private var sizeText: String { "\(item.pixelWidth) × \(item.pixelHeight)" }

    var body: some View {
        HStack(spacing: 12) {
            thumbnail
            TimelineView(.periodic(from: .now, by: 30)) { context in
                VStack(alignment: .leading, spacing: 2) {
                    HStack(spacing: 4) {
                        Text(RelativeTime.string(for: item.createdAt, now: context.date))
                            .font(.system(size: 13, weight: .medium))
                        if item.pinned {
                            Image(systemName: "pin.fill")
                                .font(.system(size: 9, weight: .semibold))
                                .foregroundStyle(.secondary)
                                .rotationEffect(.degrees(45))
                                .transition(.opacity)
                        }
                    }
                    Text(sizeText)
                        .font(.system(size: 11))
                        .foregroundStyle(.secondary)
                        .monospacedDigit()
                }
                .lineLimit(1)
            }
            Spacer(minLength: 0)
            if isSelected && !isDragging {
                actions.transition(.opacity)
            }
        }
        .padding(8)
        .frame(height: Self.height)
        .background(
            RoundedRectangle(cornerRadius: 8, style: .continuous)
                .fill(Color.primary.opacity((isSelected || isPreviewed) && !isDragging ? 0.09 : 0))
        )
        .overlay(
            RoundedRectangle(cornerRadius: 8, style: .continuous)
                .strokeBorder(Color.primary.opacity(isDragging ? 0.22 : 0), lineWidth: 1)
        )
        .contentShape(Rectangle())
        .opacity(isDragging ? 0.45 : 1)
        .scaleEffect(model.pulseID == item.id ? 0.97 : 1)
        .offset(x: swipeOffset)
        .opacity(Double(max(0.15, 1 - abs(swipeOffset) / 260)))
        .opacity(isClearing ? 0 : 1)
        .animation(.easeOut(duration: 0.18).delay(model.clearDelay(forIndex: index)), value: isClearing)
        .opacity(model.revealed ? 1 : 0)
        .offset(y: model.revealed || reduceMotion ? 0 : 5)
        .animation(PanelModel.houseSpring.delay(Double(min(index, 6)) * 0.02), value: model.revealed)
        .animation(.easeOut(duration: 0.12), value: isSelected)
        .onHover { hovering in
            if hovering {
                model.selection = item.id
            } else if model.selection == item.id {
                model.selection = nil
            }
        }
        .onTapGesture { model.togglePreview(item.id) }
        .gesture(
            DragGesture(minimumDistance: 4)
                .onChanged { _ in model.beginDrag(item.id) }
        )
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(accessibilityText)
        .accessibilityAddTraits(isSelected ? .isSelected : [])
        .accessibilityAction { model.togglePreview(item.id) }
        .accessibilityAction(named: "Copy") { model.copy(item.id) }
        .accessibilityAction(named: item.pinned ? "Unpin" : "Pin") { model.togglePin(item.id) }
        .accessibilityAction(named: "Delete") { model.delete([item.id]) }
    }

    private var thumbnail: some View {
        ZStack {
            Color.primary.opacity(0.06)
            if let image = thumbnails.image(for: item.id, url: fileURL) {
                Image(nsImage: image)
                    .resizable()
                    .interpolation(.high)
                    .scaledToFill()
                    .transition(.opacity)
            }
        }
        .frame(width: 72, height: 48)
        .onGeometryChange(for: CGRect.self) { proxy in
            proxy.frame(in: .global)
        } action: { frame in
            model.thumbnailFrames[item.id] = frame
        }
        .clipShape(RoundedRectangle(cornerRadius: 5, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 5, style: .continuous)
                .strokeBorder(Color.primary.opacity(0.14), lineWidth: 0.5)
        )
        .overlay(
            RoundedRectangle(cornerRadius: 7, style: .continuous)
                .strokeBorder(Color.accentColor, lineWidth: 2)
                .padding(-3)
                .opacity(isFresh ? 1 : 0)
        )
    }

    private var actions: some View {
        HStack(spacing: 4) {
            IconButton(symbol: item.pinned ? "pin.slash" : "pin", label: item.pinned ? "Unpin" : "Pin") {
                model.togglePin(item.id)
            }
            IconButton(symbol: model.copiedID == item.id ? "checkmark" : "doc.on.doc", label: "Copy") {
                model.copy(item.id)
            }
            IconButton(symbol: "xmark", label: "Delete") {
                model.delete([item.id])
            }
        }
    }

    private var accessibilityText: String {
        let time = RelativeTime.string(for: item.createdAt)
        let size = "\(item.pixelWidth) by \(item.pixelHeight)"
        return "Screenshot, \(time), \(size)" + (item.pinned ? ", pinned" : "")
    }
}
