import AppKit
import ImageIO

/// Small, downsampled copies of screenshots for the list rows and drag images.
@MainActor
final class ThumbnailCache: ObservableObject {
    @Published private(set) var images: [UUID: NSImage] = [:]
    private var requested: Set<UUID> = []

    /// Returns the thumbnail if ready, otherwise starts loading it and returns nil.
    func image(for id: UUID, url: URL) -> NSImage? {
        if let image = images[id] { return image }
        if !requested.contains(id) {
            requested.insert(id)
            load(id) { CGImageSourceCreateWithURL(url as CFURL, nil) }
        }
        return nil
    }

    /// Builds the thumbnail straight from captured data, before the file is read back.
    func prime(_ id: UUID, pngData: Data) {
        requested.insert(id)
        load(id) { CGImageSourceCreateWithData(pngData as CFData, nil) }
    }

    func forget(_ ids: [UUID]) {
        for id in ids {
            images[id] = nil
            requested.remove(id)
        }
    }

    private func load(_ id: UUID, source: @escaping @Sendable () -> CGImageSource?) {
        Task.detached(priority: .userInitiated) {
            let cgImage = source().flatMap(ThumbnailCache.thumbnail)
            await MainActor.run { [weak self] in
                guard let self, let cgImage else { return }
                self.images[id] = NSImage(cgImage: cgImage, size: .zero)
            }
        }
    }

    nonisolated private static func thumbnail(from source: CGImageSource) -> CGImage? {
        let options: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            // 72 x 48pt at 2x, with room for the larger drag image.
            kCGImageSourceThumbnailMaxPixelSize: 320,
        ]
        return CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary)
    }
}
