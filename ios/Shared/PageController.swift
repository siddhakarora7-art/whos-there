import UIKit
import WebKit

/// Something sent here from another app's Share menu.
struct SharedItem: Encodable {
    var text: String?
    /// A JPEG, as base64.
    var picture: String?
}

/// Shows the page, and does the few things for it that only the phone can do.
final class PageController: UIViewController, WKNavigationDelegate, WKScriptMessageHandlerWithReply {
    /// Rings a number or opens a link. The Share menu version has no way to do this.
    var openOutside: ((URL) -> Void)?

    private let shared: SharedItem?
    private var screen: String
    private lazy var webView = makeWebView()

    init(screen: String = "check", shared: SharedItem? = nil) {
        self.screen = screen
        self.shared = shared
        super.init(nibName: nil, bundle: nil)
    }

    required init?(coder: NSCoder) { fatalError("not used") }

    override func loadView() { view = webView }

    override func viewDidLoad() {
        super.viewDidLoad()
        webView.load(URLRequest(url: BundledFiles.page(screen)))
    }

    /// Goes to one of the page's screens, such as "call" or "help".
    func show(_ screen: String) {
        self.screen = screen
        guard isViewLoaded else { return }
        webView.evaluateJavaScript("location.hash = '#\(screen)'")
    }

    private func makeWebView() -> WKWebView {
        let handed = shared.flatMap { try? JSONEncoder().encode($0) }.map { String(decoding: $0, as: UTF8.self) } ?? "null"
        let bridge = """
        window.phone = {
          sharing: \(shared != nil), shared: \(handed),
          read: picture => webkit.messageHandlers.phone.postMessage({ read: picture }),
          copy: text => webkit.messageHandlers.phone.postMessage({ copy: text })
        };
        """
        let setup = WKWebViewConfiguration()
        setup.setURLSchemeHandler(BundledFiles(), forURLScheme: BundledFiles.scheme)
        setup.userContentController.addUserScript(WKUserScript(source: bridge, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        setup.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "phone")

        let web = WKWebView(frame: .zero, configuration: setup)
        web.navigationDelegate = self
        web.isOpaque = false
        web.backgroundColor = .wall
        web.scrollView.backgroundColor = .wall
        web.scrollView.contentInsetAdjustmentBehavior = .never // the page leaves room for the notch itself
        #if DEBUG
        web.isInspectable = true
        #endif
        return web
    }

    // MARK: What the page asks the phone to do

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) async -> (Any?, String?) {
        guard let ask = message.body as? [String: String] else { return (nil, "not understood") }
        if let text = ask["copy"] {
            UIPasteboard.general.string = text
            return (true, nil)
        }
        if let picture = ask["read"], let data = Data(base64Encoded: picture) {
            do { return (try await Reader.words(in: data), nil) } catch { return (nil, "couldn't read the picture") }
        }
        return (nil, "not understood")
    }

    // MARK: Staying on the page

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let url = action.request.url else { return .cancel }
        if url.scheme == BundledFiles.scheme { return .allow }
        if action.navigationType == .linkActivated, ["tel", "sms", "https"].contains(url.scheme) { openOutside?(url) }
        return .cancel
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.load(URLRequest(url: BundledFiles.page(screen)))
    }
}

extension UIColor {
    /// The page's own background, so nothing flashes white while it opens.
    static let wall = UIColor { $0.userInterfaceStyle == .dark
        ? UIColor(red: 0x2a / 255, green: 0x1a / 255, blue: 0x3c / 255, alpha: 1)
        : UIColor(red: 0xf6 / 255, green: 0xc6 / 255, blue: 0xcc / 255, alpha: 1)
    }
}
