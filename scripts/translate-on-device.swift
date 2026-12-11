import Foundation
import Translation

@main struct BlogTranslation {
    static func main() async throws {
        let ko = Locale.Language(identifier: "ko")
        let en = Locale.Language(identifier: "en")
        let status = await LanguageAvailability().status(from: ko, to: en)
        guard status == .installed else {
            FileHandle.standardError.write(Data("Korean-English models: \(status)\n".utf8))
            exit(2)
        }
        let input = FileHandle.standardInput.readDataToEndOfFile()
        let texts = try JSONDecoder().decode([String].self, from: input)
        let session = TranslationSession(installedSource: ko, target: en)
        var translated: [String] = []
        for start in stride(from: 0, to: texts.count, by: 64) {
            let end = min(start + 64, texts.count)
            let requests = texts[start..<end].map { TranslationSession.Request(sourceText: $0) }
            let responses = try await session.translations(from: requests)
            translated.append(contentsOf: responses.map(\.targetText))
            if start % 640 == 0 {
                FileHandle.standardError.write(Data("Translated \(end)/\(texts.count) segments\n".utf8))
            }
        }
        try FileHandle.standardOutput.write(contentsOf: JSONEncoder().encode(translated))
    }
}
