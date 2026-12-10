import { getContainer } from "@/composition/container";
import { ok, requireUser, route } from "../../_lib/http";
import { pdfFromForm } from "../../_lib/pdf-upload";

/** Page count and first-page thumbnail for the issue form (not stored). */
export const POST = route(async (request) => {
  const user = await requireUser();
  const pdf = await pdfFromForm(await request.formData());
  const { pageCount, thumbnailPng } = await getContainer().previewPdf({ actorUserId: user.id, pdf });
  return ok({ pageCount, thumbnail: `data:image/png;base64,${Buffer.from(thumbnailPng).toString("base64")}` });
});
