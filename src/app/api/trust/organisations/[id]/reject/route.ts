import { z } from "zod";
import { getContainer } from "@/composition/container";
import { ok, requireUser, route } from "../../../../_lib/http";

const Body = z.object({ reason: z.string().max(500) });

export const POST = route(async (request, { params }: RouteContext<"/api/trust/organisations/[id]/reject">) => {
  const user = await requireUser();
  const { id } = await params;
  const { reason } = Body.parse(await request.json());
  const organisation = await getContainer().rejectOrganisation({ actorUserId: user.id, organisationId: id, reason });
  return ok({ organisation });
});
