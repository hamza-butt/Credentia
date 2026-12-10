import { PDFDocument, StandardFonts } from "pdf-lib";

/** A small A4 PDF with one line of text per page. */
export async function samplePdf(lines: string[] = ["Winner (team)"]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const line of lines) {
    doc.addPage([595, 842]).drawText(line, { x: 72, y: 700, size: 24, font });
  }
  return doc.save();
}
