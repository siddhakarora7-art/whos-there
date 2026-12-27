import UniformTypeIdentifiers
import WebKit

/// Serves the page from inside the app. The rules sent with every file stop the page contacting anything else.
final class BundledFiles: NSObject, WKURLSchemeHandler {
    static let scheme = "whosthere"
    static func page(_ screen: String) -> URL { URL(string: "\(scheme)://app/index.html#\(screen)")! }

    private static let rules = "default-src \(scheme): 'unsafe-inline'; img-src \(scheme): blob: data:; connect-src 'none'; form-action 'none'"
    private let folder = Bundle.main.bundleURL.appendingPathComponent("web", isDirectory: true).standardizedFileURL

    func webView(_ webView: WKWebView, start task: any WKURLSchemeTask) {
        guard let url = task.request.url else { return task.didFailWithError(URLError(.badURL)) }
        let file = folder.appendingPathComponent(url.path).standardizedFileURL
        guard file.path.hasPrefix(folder.path + "/"), let data = try? Data(contentsOf: file) else {
            return task.didFailWithError(URLError(.fileDoesNotExist))
        }
        let type = UTType(filenameExtension: file.pathExtension)?.preferredMIMEType ?? "application/octet-stream"
        let headers = [
            "Content-Type": type.hasPrefix("text/") ? "\(type); charset=utf-8" : type,
            "Content-Length": String(data.count),
            "Content-Security-Policy": Self.rules,
        ]
        task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: nil, headerFields: headers)!)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: any WKURLSchemeTask) {}
}
