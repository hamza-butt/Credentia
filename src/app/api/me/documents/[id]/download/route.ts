import { getContainer } from "@/composition/container";
import { requireUser, route } from "../../../../_lib/http";

export const GET = route(async (_request, { params }: RouteContext<"/api/me/documents/[id]/download">) => {
  const user = await requireUser();
  const { id } = await params;
  const { fileName, pdf } = await getContainer().downloadDocument({ actorEmail: user.email, credentialId: decodeURIComponent(id) });
  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
