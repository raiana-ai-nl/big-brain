import ExpoModulesCore
import PDFKit
import UIKit

public class PdfRowsModule: Module {
  public func definition() -> ModuleDefinition {
    Name("PdfRows")

    AsyncFunction("extract") { (uri: String) throws -> [[String: Any]] in
      try pdfRows(at: uri)
    }
  }
}

struct PdfOpenError: LocalizedError {
  let uri: String
  var errorDescription: String? { "Cannot open PDF at \(uri)" }
}

// One row per text line: page (1-based), font size, x and baseline y in PDF points (origin bottom-left), text.
private func pdfRows(at uri: String) throws -> [[String: Any]] {
  let url = URL(string: uri).flatMap { $0.isFileURL ? $0 : nil } ?? URL(fileURLWithPath: uri)
  guard let document = PDFDocument(url: url) else { throw PdfOpenError(uri: uri) }
  var rows: [[String: Any]] = []
  for index in 0..<document.pageCount {
    guard let page = document.page(at: index),
          let all = page.selection(for: page.bounds(for: .mediaBox)) else { continue }
    for line in all.selectionsByLine() {
      guard let text = line.string?.trimmingCharacters(in: .whitespacesAndNewlines), !text.isEmpty,
            let attributed = line.attributedString, attributed.length > 0,
            let font = attributed.attribute(.font, at: 0, effectiveRange: nil) as? UIFont else { continue }
      let box = line.bounds(for: page)
      // The box starts at the descender; the parser's sizes and gaps were measured on baselines.
      rows.append([
        "page": index + 1,
        "size": Double(font.pointSize),
        "x": Double(box.minX),
        "y": Double(box.minY - font.descender),
        "text": text,
      ])
    }
  }
  return rows
}
