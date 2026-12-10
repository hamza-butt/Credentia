import { toCredentialSummary } from "@/application/views";
import { getContainer } from "@/composition/container";
import { ok, requireUser, route } from "../../../../_lib/http";

export const POST = route(async (_request, { params }: RouteContext<"/api/org/credentials/[id]/revoke">) => {
  const user = await requireUser();
  const { id } = await params;
  const { credential } = await getContainer().revokeCredential({ actorUserId: user.id, credentialId: decodeURIComponent(id) });
  return ok({ credential: toCredentialSummary(credential) });
});
