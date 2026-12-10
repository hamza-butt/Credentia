// Source PDFs for the demo documents (before CREDENTIA stamps them). Seed only.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { type PDFFont, type PDFPage, PDFDocument, rgb, StandardFonts } from "pdf-lib";

const W = 595;
const H = 842;
const PAPER = rgb(1, 0.992, 0.973);
const INK = rgb(0.059, 0.106, 0.176);
const SLATE = rgb(0.337, 0.376, 0.431);
const BRAND = rgb(0.031, 0.498, 0.357);
const LINE = rgb(0.89, 0.906, 0.933);

type Fonts = { sans: PDFFont; serif: PDFFont; serifItalic: PDFFont; serifBold: PDFFont };

async function newDocument(title: string) {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(title);
  doc.setProducer("CREDENTIA demo seed");
  const fonts: Fonts = {
    // Liberation Sans covers "ș"; the standard Times fonts do not, so they are used only for ASCII-safe text.
    sans: await doc.embedFont(await readFile(join(process.cwd(), "node_modules/pdfjs-dist/standard_fonts/LiberationSans-Regular.ttf")), { subset: true }),
    serif: await doc.embedFont(StandardFonts.TimesRoman),
    serifItalic: await doc.embedFont(StandardFonts.TimesRomanItalic),
    serifBold: await doc.embedFont(StandardFonts.TimesRomanBold),
  };
  const page = doc.addPage([W, H]);
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: PAPER });
  return { doc, page, fonts };
}

function centred(page: PDFPage, text: string, y: number, font: PDFFont, size: number, color = INK) {
  page.drawText(text, { x: (W - font.widthOfTextAtSize(text, size)) / 2, y, size, font, color });
}

export type CertificateContent = {
  organisation: string;
  /** Lines of the award, e.g. "Master of Science, Software Engineering". Split on ", ". */
  title: string;
  holder: string;
  /** e.g. "Timișoara, 3 July 2026" */
  placeAndDate: string;
  credentialId?: string;
  signatories: [string, string];
  monogram: string;
};

/** Where the title lines are drawn; the tampered copy needs the same positions. */
export const TITLE_FIRST_Y = 470;
export const TITLE_SIZE = 26;
export const TITLE_LINE_GAP = 36;

export async function certificatePdf(c: CertificateContent): Promise<Uint8Array> {
  const { doc, page, fonts } = await newDocument(`${c.title}: ${c.holder}`);
  page.drawRectangle({ x: 28, y: 28, width: W - 56, height: H - 56, borderColor: BRAND, borderWidth: 1.2 });
  page.drawRectangle({ x: 34, y: 34, width: W - 68, height: H - 68, borderColor: LINE, borderWidth: 0.6 });

  // Monogram seal
  page.drawCircle({ x: W / 2, y: 712, size: 34, borderColor: BRAND, borderWidth: 1.2 });
  page.drawCircle({ x: W / 2, y: 712, size: 28, borderColor: BRAND, borderWidth: 0.5 });
  centred(page, c.monogram, 706, fonts.serifBold, 16, BRAND);

  centred(page, c.organisation.toUpperCase(), 640, fonts.sans, 11, SLATE);
  centred(page, "This is to certify that", 590, fonts.serifItalic, 14, SLATE);
  centred(page, c.holder, 548, fonts.serifItalic, 34);
  centred(page, "has been awarded", 510, fonts.serifItalic, 14, SLATE);
  c.title.split(", ").forEach((line, i) => centred(page, line, TITLE_FIRST_Y - i * TITLE_LINE_GAP, fonts.serif, TITLE_SIZE - i * 6));

  centred(page, c.placeAndDate, 330, fonts.sans, 11, SLATE);
  c.signatories.forEach((name, i) => {
    const x = i === 0 ? 100 : W - 100 - 160;
    page.drawLine({ start: { x, y: 200 }, end: { x: x + 160, y: 200 }, thickness: 0.6, color: SLATE });
    const width = fonts.sans.widthOfTextAtSize(name, 10);
    page.drawText(name, { x: x + (160 - width) / 2, y: 184, size: 10, font: fonts.sans, color: SLATE });
  });
  if (c.credentialId) centred(page, `Certificate no. ${c.credentialId}`, 70, fonts.sans, 9, SLATE);
  return doc.save();
}

export type LetterContent = {
  organisation: string;
  address: string;
  date: string;
  heading: string;
  paragraphs: string[];
  signatory: string;
  role: string;
  credentialId: string;
};

export async function letterPdf(l: LetterContent): Promise<Uint8Array> {
  const { doc, page, fonts } = await newDocument(`${l.heading}`);
  const left = 72;
  page.drawRectangle({ x: 0, y: H - 10, width: W, height: 10, color: BRAND });
  page.drawText(l.organisation, { x: left, y: 770, size: 18, font: fonts.sans, color: INK });
  page.drawText(l.address, { x: left, y: 752, size: 9, font: fonts.sans, color: SLATE });
  page.drawLine({ start: { x: left, y: 736 }, end: { x: W - left, y: 736 }, thickness: 0.6, color: LINE });
  page.drawText(l.date, { x: left, y: 700, size: 10, font: fonts.sans, color: SLATE });
  page.drawText(l.heading, { x: left, y: 662, size: 20, font: fonts.serif, color: INK });

  let y = 620;
  for (const paragraph of l.paragraphs) {
    for (const line of wrap(paragraph, fonts.sans, 11, W - 2 * left)) {
      page.drawText(line, { x: left, y, size: 11, font: fonts.sans, color: INK });
      y -= 17;
    }
    y -= 10;
  }
  page.drawLine({ start: { x: left, y: y - 50 }, end: { x: left + 170, y: y - 50 }, thickness: 0.6, color: SLATE });
  page.drawText(l.signatory, { x: left, y: y - 66, size: 10, font: fonts.sans, color: INK });
  page.drawText(l.role, { x: left, y: y - 80, size: 10, font: fonts.sans, color: SLATE });
  page.drawText(`Reference ${l.credentialId}`, { x: left, y: 70, size: 9, font: fonts.sans, color: SLATE });
  return doc.save();
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) > width && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * A forgery as a PDF editor would make it: paint over one title line on the stamped file and write new text.
 * The file then no longer matches its fingerprint.
 */
export async function tamperTitleLine(stamped: Uint8Array, lineIndex: number, from: string, to: string): Promise<Uint8Array> {
  const doc = await PDFDocument.load(stamped);
  const page = doc.getPage(0);
  const serif = await doc.embedFont(StandardFonts.TimesRoman);
  const size = TITLE_SIZE - lineIndex * 6;
  const y = TITLE_FIRST_Y - lineIndex * TITLE_LINE_GAP;
  const oldWidth = serif.widthOfTextAtSize(from, size);
  page.drawRectangle({ x: (W - oldWidth) / 2 - 6, y: y - size * 0.3, width: oldWidth + 12, height: size * 1.25, color: PAPER });
  centred(page, to, y, serif, size);
  return doc.save();
}
