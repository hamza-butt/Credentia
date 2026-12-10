import { getContainer } from "@/composition/container";
import { ok, requireUser, route } from "../../../../_lib/http";

export const POST = route(async (_request, { params }: RouteContext<"/api/me/shares/[id]/cancel">) => {
  const user = await requireUser();
  const { id } = await params;
  return ok(await getContainer().cancelShare({ actorUserId: user.id, shareId: decodeURIComponent(id) }));
});
