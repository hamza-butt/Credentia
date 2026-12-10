import { MAX_PDF_BYTES } from "@/domain/entities/credential";
import { Forbidden, InvalidInput } from "@/domain/errors/domain-error";
import type { PdfPageRenderer } from "@/domain/ports/pdf";
import type { OrganisationRepository } from "@/domain/ports/repositories";

/** Before issuing: page count and a first-page thumbnail of the dropped PDF, for the organisation's own check. */
export async function previewPdf(
  deps: { organisations: OrganisationRepository; renderer: PdfPageRenderer },
  input: { actorUserId: string; pdf: Uint8Array },
) {
  const organisation = await deps.organisations.findByOwner(input.actorUserId);
  if (organisation?.status !== "verified") throw new Forbidden("Only a verified organisation can issue documents.");
  if (input.pdf.byteLength > MAX_PDF_BYTES) throw new InvalidInput("The PDF is larger than 10 MB.");
  const pageCount = await deps.renderer.pageCount(input.pdf);
  const thumbnailPng = await deps.renderer.renderPage(input.pdf, 1, null);
  return { pageCount, thumbnailPng };
}
