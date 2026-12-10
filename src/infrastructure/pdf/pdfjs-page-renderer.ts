import "server-only";
import { createCanvas, GlobalFonts, type SKRSContext2D } from "@napi-rs/canvas";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { InvalidInput, NotFound } from "@/domain/errors/domain-error";
import type { PdfPageRenderer } from "@/domain/ports/pdf";
import { SANS_FONT_PATH, STANDARD_FONTS_DIR } from "./fonts";

const SCALE = 1.5;
const WATERMARK_FONT = "CredentiaWatermark";
GlobalFonts.registerFromPath(SANS_FONT_PATH, WATERMARK_FONT);

/** Renders one PDF page to PNG at 1.5x with a diagonal watermark burnt into the pixels. */
export class PdfJsPageRenderer implements PdfPageRenderer {
  async pageCount(pdf: Uint8Array): Promise<number> {
    return withDocument(pdf, async (doc) => doc.numPages);
  }

  async pageSizes(pdf: Uint8Array) {
    return withDocument(pdf, async (doc) => {
      const sizes = [];
      for (let n = 1; n <= doc.numPages; n++) {
        const viewport = (await doc.getPage(n)).getViewport({ scale: SCALE });
        sizes.push({ width: Math.ceil(viewport.width), height: Math.ceil(viewport.height) });
      }
      return sizes;
    });
  }

  async renderPage(pdf: Uint8Array, pageNumber: number, watermark: string | null): Promise<Uint8Array> {
    return withDocument(pdf, async (doc) => {
      if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > doc.numPages) {
        throw new NotFound(`This document has no page ${pageNumber}.`);
      }
      const page = await doc.getPage(pageNumber);
      const viewport = page.getViewport({ scale: SCALE });
      const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
      const context = canvas.getContext("2d");
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({
        canvas: canvas as unknown as HTMLCanvasElement,
        canvasContext: context as unknown as CanvasRenderingContext2D,
        viewport,
      }).promise;
      if (watermark !== null) drawWatermark(context, canvas.width, canvas.height, watermark);
      return new Uint8Array(await canvas.encode("png"));
    });
  }
}

type PdfDocument = Awaited<ReturnType<typeof getDocument>["promise"]>;

async function withDocument<T>(pdf: Uint8Array, run: (doc: PdfDocument) => Promise<T>): Promise<T> {
  const task = getDocument({
    data: new Uint8Array(pdf), // a copy (pdf.js detaches it), and never a Buffer (pdf.js refuses those)
    standardFontDataUrl: STANDARD_FONTS_DIR,
    verbosity: 0,
  });
  try {
    let doc: PdfDocument;
    try {
      doc = await task.promise;
    } catch {
      throw new InvalidInput("The PDF could not be read. It may be damaged or password protected.");
    }
    return await run(doc);
  } finally {
    await task.destroy();
  }
}

/** Rows of the watermark text at -30°, offset row by row, covering the whole page. */
function drawWatermark(ctx: SKRSContext2D, width: number, height: number, text: string) {
  const fontSize = Math.round(width / 38);
  const diagonal = Math.hypot(width, height);
  const line = `${text}      `;
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate((-30 * Math.PI) / 180);
  ctx.font = `${fontSize}px ${WATERMARK_FONT}`;
  ctx.fillStyle = "rgba(15, 27, 45, 0.13)";
  ctx.textBaseline = "middle";
  const step = ctx.measureText(line).width;
  for (let y = -diagonal / 2, row = 0; y < diagonal / 2; y += fontSize * 7, row++) {
    for (let x = -diagonal / 2 - (row % 2) * (step / 2); x < diagonal / 2; x += step) {
      ctx.fillText(line, x, y);
    }
  }
  ctx.restore();
}
