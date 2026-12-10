import "server-only";
import { readFile } from "node:fs/promises";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, type PDFFont, type PDFPage, rgb } from "pdf-lib";
import QRCode from "qrcode";
import { InvalidInput } from "@/domain/errors/domain-error";
import type { PdfStamper, VerificationTag } from "@/domain/ports/pdf";
import { SANS_FONT_PATH } from "./fonts";

// Band height in PDF points. The page is made taller by this much, so the band never covers content.
const BAND = 54;
const QR_SIZE = 42;
const PAD = 12;
const BRAND = rgb(8 / 255, 127 / 255, 91 / 255);
const BRAND_TINT = rgb(230 / 255, 247 / 255, 241 / 255);
const SLATE = rgb(86 / 255, 96 / 255, 110 / 255);
const WHITE = rgb(1, 1, 1);

export class PdfLibStamper implements PdfStamper {
  async stamp(pdf: Uint8Array, tag: VerificationTag): Promise<{ pdf: Uint8Array; pageCount: number }> {
    const doc = await loadPdf(pdf);
    doc.registerFontkit(fontkit);
    const font = await doc.embedFont(await readFile(SANS_FONT_PATH), { subset: true });
    const qr = QRCode.create(tag.checkUrl, { errorCorrectionLevel: "M" }).modules;

    for (const page of doc.getPages()) drawBand(page, font, tag, qr);
    return { pdf: await doc.save(), pageCount: doc.getPageCount() };
  }
}

async function loadPdf(bytes: Uint8Array): Promise<PDFDocument> {
  const header = new TextDecoder("latin1").decode(bytes.subarray(0, 1024));
  if (!header.includes("%PDF-")) throw new InvalidInput("The file is not a PDF.");
  try {
    const doc = await PDFDocument.load(bytes);
    if (doc.getPageCount() === 0) throw new Error("no pages");
    return doc;
  } catch {
    throw new InvalidInput("The PDF could not be read. It may be damaged or password protected.");
  }
}

type QrModules = { size: number; get(row: number, col: number): number };

// shortcut: assumes pages are not rotated (/Rotate 0); rotated scans would get the band on a side edge.
function drawBand(page: PDFPage, font: PDFFont, tag: VerificationTag, qr: QrModules) {
  const media = page.getMediaBox();
  const crop = page.getCropBox();
  page.setMediaBox(media.x, media.y - BAND, media.width, media.height + BAND);
  page.setCropBox(crop.x, crop.y - BAND, crop.width, crop.height + BAND);

  const x = crop.x;
  const y = crop.y - BAND;
  page.drawRectangle({ x, y, width: crop.width, height: BAND, color: BRAND_TINT });
  page.drawLine({ start: { x, y: y + BAND }, end: { x: x + crop.width, y: y + BAND }, thickness: 0.75, color: BRAND });

  // QR code on the right, on a white square with a quiet zone.
  const qrX = x + crop.width - PAD - QR_SIZE;
  const qrY = y + (BAND - QR_SIZE) / 2;
  page.drawRectangle({ x: qrX - 2, y: qrY - 2, width: QR_SIZE + 4, height: QR_SIZE + 4, color: WHITE });
  const cell = QR_SIZE / qr.size;
  for (let row = 0; row < qr.size; row++) {
    // One rectangle per horizontal run of dark modules.
    for (let col = 0; col < qr.size; col++) {
      if (!qr.get(row, col)) continue;
      let end = col;
      while (end + 1 < qr.size && qr.get(row, end + 1)) end++;
      page.drawRectangle({
        x: qrX + col * cell,
        y: qrY + QR_SIZE - (row + 1) * cell,
        width: (end - col + 1) * cell,
        height: cell,
        color: BRAND,
      });
      col = end;
    }
  }

  const textWidth = qrX - x - 2 * PAD;
  const main = fitSize(font, tag.text, textWidth, 8, 5);
  page.drawText(tag.text, { x: x + PAD, y: y + BAND / 2 + 3, size: main, font, color: BRAND });
  const hint = `Scan the code or open ${tag.checkUrl} to check this document.`;
  page.drawText(hint, { x: x + PAD, y: y + BAND / 2 - 10, size: fitSize(font, hint, textWidth, 6.5, 4), font, color: SLATE });
}

/** Largest size from `max` down to `min` at which the text fits the width. */
function fitSize(font: PDFFont, text: string, width: number, max: number, min: number): number {
  const size = (width / font.widthOfTextAtSize(text, 1)) * 0.98;
  return Math.max(min, Math.min(max, size));
}
