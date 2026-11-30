import { requireNativeModule } from "expo";

// One text line of a PDF: page is 1-based; x and y (baseline) are PDF points from the bottom-left.
export type PdfRow = { page: number; size: number; x: number; y: number; text: string };

type PdfRowsNativeModule = {
  extract(uri: string): Promise<PdfRow[]>;
};

const native = requireNativeModule<PdfRowsNativeModule>("PdfRows");

// Reads every line of the PDF at a file:// URI (iOS only, uses PDFKit).
export function extractPdfRows(uri: string): Promise<PdfRow[]> {
  return native.extract(uri);
}
