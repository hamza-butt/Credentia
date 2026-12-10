export type VerificationTag = {
  /** "Verified by CREDENTIA · issued by … · CRED-…" */
  text: string;
  /** Where the QR code points: the public check for this credential. */
  checkUrl: string;
};

export interface PdfStamper {
  /** Adds the verification tag band to every page. Throws InvalidInput if the bytes are not a readable PDF. */
  stamp(pdf: Uint8Array, tag: VerificationTag): Promise<{ pdf: Uint8Array; pageCount: number }>;
}

export interface PdfPageRenderer {
  /** Throws InvalidInput if the bytes are not a readable PDF. */
  pageCount(pdf: Uint8Array): Promise<number>;
  /** Pixel size of every page as renderPage draws it, so viewers can reserve the space. */
  pageSizes(pdf: Uint8Array): Promise<{ width: number; height: number }[]>;
  /**
   * One page (1-based) as a PNG at 1.5x. The watermark is drawn into the pixels unless it is null (only for
   * previews shown to the issuer). Throws NotFound for a page out of range.
   */
  renderPage(pdf: Uint8Array, pageNumber: number, watermark: string | null): Promise<Uint8Array>;
}
