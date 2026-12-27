import Foundation
import Vision

/// Reads the words in a picture, on the phone. The picture isn't sent anywhere.
enum Reader {
    static func words(in picture: Data) async throws -> String {
        try await Task.detached(priority: .userInitiated) {
            let request = VNRecognizeTextRequest()
            request.recognitionLevel = .accurate
            request.automaticallyDetectsLanguage = true
            // "Correcting" a misspelled bank name or web address would hide the very thing we're looking for.
            request.usesLanguageCorrection = false
            try VNImageRequestHandler(data: picture).perform([request])
            return (request.results ?? []).compactMap { $0.topCandidates(1).first?.string }.joined(separator: "\n")
        }.value
    }
}
