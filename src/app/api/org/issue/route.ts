import { z } from "zod";
import { toCredentialSummary } from "@/application/views";
import { getContainer } from "@/composition/container";
import { CREDENTIAL_TYPES } from "@/domain/value-objects/kinds";
import { ok, requireUser, route } from "../../_lib/http";
import { pdfFromForm } from "../../_lib/pdf-upload";

const Fields = z.object({
  recipientEmail: z.string().max(254),
  recipientName: z.string().max(300),
  title: z.string().max(300),
  type: z.enum(CREDENTIAL_TYPES),
});

export const POST = route(async (request) => {
  const user = await requireUser();
  const form = await request.formData();
  const fields = Fields.parse(Object.fromEntries(["recipientEmail", "recipientName", "title", "type"].map((k) => [k, form.get(k)])));
  const pdf = await pdfFromForm(form);
  const { credential, emailSent } = await getContainer().issueCredential({ actorUserId: user.id, pdf, ...fields });
  return ok({ credential: toCredentialSummary(credential), emailSent }, 201);
});
