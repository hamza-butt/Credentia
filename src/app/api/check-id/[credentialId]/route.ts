import { getContainer } from "@/composition/container";
import { ok, route } from "../../_lib/http";

/** Public: the same check by certificate ID (the QR code in the verification tag). */
export const GET = route(async (_request, { params }: RouteContext<"/api/check-id/[credentialId]">) => {
  const { credentialId } = await params;
  return ok(await getContainer().checkId({ credentialId: decodeURIComponent(credentialId) }));
});
