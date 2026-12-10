import { getContainer } from "@/composition/container";
import { ok, requireUser, route } from "../../_lib/http";

export const GET = route(async () => {
  const user = await requireUser();
  return ok({ documents: await getContainer().listMyDocuments({ actorEmail: user.email }) });
});
