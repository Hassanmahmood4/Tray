import Foundation

/// One screenshot kept by Tray. Stored as `<id>.png` plus an entry in `index.json`.
struct TrayItem: Identifiable, Codable, Equatable {
    let id: UUID
    let fileName: String
    let createdAt: Date
    let pixelWidth: Int
    let pixelHeight: Int
    var pinned: Bool

    /// The pasteboard `changeCount` when this image was last on the clipboard.
    /// Only meaningful for the current session, so it is not saved.
    var changeCount: Int? = nil

    enum CodingKeys: String, CodingKey {
        case id, fileName, createdAt, pixelWidth, pixelHeight, pinned
    }
}

/// An item taken out of the list, with the position it held, so Undo can put it back.
struct RemovedItem {
    let item: TrayItem
    let index: Int
}
