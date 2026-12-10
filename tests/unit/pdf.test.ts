import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { InvalidInput, NotFound } from "@/domain/errors/domain-error";
import { NodeHasher } from "@/infrastructure/crypto/node-hasher";
import { PdfJsPageRenderer } from "@/infrastructure/pdf/pdfjs-page-renderer";
import { PdfLibStamper } from "@/infrastructure/pdf/pdf-lib-stamper";
import { pdfText } from "./helpers/pdf-text";
import { samplePdf } from "./helpers/sample-pdf";

const stamper = new PdfLibStamper();
const tag = {
  text: "Verified by CREDENTIA · issued by Politehnica University of Timișoara · CRED-UPT-HACK-2026-1043",
  checkUrl: "http://localhost:3000/check?id=CRED-UPT-HACK-2026-1043",
};

describe("PdfLibStamper", () => {
  it("adds the verification tag to every page below the content and changes the fingerprint", async () => {
    const original = await samplePdf(["Winner (team)", "Page two"]);
    const { pdf, pageCount } = await stamper.stamp(original, tag);

    expect(pageCount).toBe(2);
    const text = await pdfText(pdf);
    expect(text).toHaveLength(2);
    for (const page of text) expect(page).toContain(tag.text);
    expect(text[0]).toContain("Winner (team)");

    const hasher = new NodeHasher();
    expect(hasher.sha256Hex(pdf)).not.toBe(hasher.sha256Hex(original));

    // The page grew downwards instead of the band covering content.
    const page = (await PDFDocument.load(pdf)).getPage(0);
    expect(page.getMediaBox()).toMatchObject({ y: -54, height: 842 + 54 });
  });

  it("refuses files that are not a readable PDF", async () => {
    await expect(stamper.stamp(new TextEncoder().encode("hello"), tag)).rejects.toThrow(InvalidInput);
    await expect(stamper.stamp(new TextEncoder().encode("%PDF-1.7 broken"), tag)).rejects.toThrow(InvalidInput);
  });
});

describe("PdfJsPageRenderer", () => {
  const renderer = new PdfJsPageRenderer();

  it("renders one page to a PNG at 1.5x", async () => {
    const { pdf } = await stamper.stamp(await samplePdf(["One", "Two"]), tag);
    const png = Buffer.from(await renderer.renderPage(pdf, 2, "Shared with XYZ GmbH · 10 Dec 2026 · view only"));
    expect(png.subarray(1, 4).toString()).toBe("PNG");
    // IHDR width and height: 595 x 896 points at 1.5x
    expect(png.readUInt32BE(16)).toBe(Math.ceil(595 * 1.5));
    expect(png.readUInt32BE(20)).toBe(Math.ceil(896 * 1.5));
  });

  it("accepts a Node Buffer and leaves the caller's bytes intact", async () => {
    const pdf = Buffer.from(await samplePdf());
    const png = await renderer.renderPage(pdf, 1, "x");
    expect(png.byteLength).toBeGreaterThan(0);
    expect(pdf.byteLength).toBeGreaterThan(0);
  });

  it("refuses a page that does not exist", async () => {
    const pdf = await samplePdf();
    await expect(renderer.renderPage(pdf, 2, "x")).rejects.toThrow(NotFound);
    await expect(renderer.renderPage(pdf, 0, "x")).rejects.toThrow(NotFound);
  });
});
