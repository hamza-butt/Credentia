import { MAX_PDF_BYTES } from "@/domain/entities/credential";
import { InvalidInput } from "@/domain/errors/domain-error";

/** The PDF from a multipart form: present, at most 10 MB and declared as a PDF (the stamper checks the bytes). */
export async function pdfFromForm(form: FormData): Promise<Uint8Array> {
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) throw new InvalidInput("Add the PDF of the document.");
  if (file.size > MAX_PDF_BYTES) throw new InvalidInput("The PDF is larger than 10 MB.");
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
    throw new InvalidInput("Only PDF files can be issued.");
  }
  return new Uint8Array(await file.arrayBuffer());
}
