import { getContainer } from "@/composition/container";
import { toOrganisationSummary } from "@/application/views";
import { ok, requireUser, route } from "../../../../_lib/http";

export const POST = route(async (_request, { params }: RouteContext<"/api/trust/organisations/[id]/approve">) => {
  const user = await requireUser();
  const { id } = await params;
  const organisation = await getContainer().approveOrganisation({ actorUserId: user.id, organisationId: id });
  return ok({ organisation: toOrganisationSummary(organisation) });
});
