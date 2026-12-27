import UIKit
import UniformTypeIdentifiers

/// "Who's There?" in the Share menu: checks what was shared right there, without leaving the other app.
@objc(ShareViewController)
final class ShareViewController: UIViewController {
    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .wall
        Task { show(await collect()) }
    }

    private func show(_ item: SharedItem) {
        let page = PageController(shared: item)
        page.title = "Who’s There?"
        page.navigationItem.rightBarButtonItem = UIBarButtonItem(systemItem: .done, primaryAction: UIAction { [weak self] _ in
            self?.extensionContext?.completeRequest(returningItems: nil)
        })
        let bar = UINavigationController(rootViewController: page)
        let look = UINavigationBarAppearance()
        look.configureWithOpaqueBackground()
        look.backgroundColor = .wall
        look.shadowColor = .clear
        bar.navigationBar.standardAppearance = look
        bar.navigationBar.scrollEdgeAppearance = look
        page.edgesForExtendedLayout = []

        addChild(bar)
        bar.view.frame = view.bounds
        bar.view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(bar.view)
        bar.didMove(toParent: self)
    }

    /// A picture wins; otherwise the words, with the link if it isn't already among them.
    private func collect() async -> SharedItem {
        let items = (extensionContext?.inputItems ?? []).compactMap { $0 as? NSExtensionItem }
        let files = items.flatMap { $0.attachments ?? [] }
        for file in files where file.hasItemConformingToTypeIdentifier(UTType.image.identifier) {
            if let picture = await jpeg(file) { return SharedItem(picture: picture) }
        }
        var words: [String] = []
        for file in files where file.hasItemConformingToTypeIdentifier(UTType.plainText.identifier) {
            if let text = try? await file.loadItem(forTypeIdentifier: UTType.plainText.identifier) as? String { words.append(text) }
        }
        if words.isEmpty { words = items.compactMap { $0.attributedContentText?.string }.filter { !$0.isEmpty } }
        for file in files where file.hasItemConformingToTypeIdentifier(UTType.url.identifier) {
            if let url = try? await file.loadItem(forTypeIdentifier: UTType.url.identifier) as? URL, !url.isFileURL,
               !words.contains(where: { $0.contains(url.absoluteString) }) { words.append(url.absoluteString) }
        }
        return SharedItem(text: words.joined(separator: " "))
    }

    /// Shrunk to a sensible size, because the Share menu gives us little memory to work with.
    private func jpeg(_ file: NSItemProvider) async -> String? {
        let data: Data? = await withCheckedContinuation { done in
            _ = file.loadDataRepresentation(forTypeIdentifier: UTType.image.identifier) { data, _ in done.resume(returning: data) }
        }
        guard let data, let source = CGImageSourceCreateWithData(data as CFData, nil),
              let small = CGImageSourceCreateThumbnailAtIndex(source, 0, [
                kCGImageSourceCreateThumbnailFromImageAlways: true,
                kCGImageSourceCreateThumbnailWithTransform: true,
                kCGImageSourceThumbnailMaxPixelSize: 2800,
              ] as CFDictionary) else { return nil }
        return UIImage(cgImage: small).jpegData(compressionQuality: 0.85)?.base64EncodedString()
    }
}
