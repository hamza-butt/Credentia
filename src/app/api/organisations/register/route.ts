import { z } from "zod";
import { getContainer } from "@/composition/container";
import { ORGANISATION_TYPES } from "@/domain/value-objects/kinds";
import { ok, requireUser, route } from "../../_lib/http";

const Body = z.object({
  type: z.enum(ORGANISATION_TYPES),
  name: z.string().max(200),
  domain: z.string().max(253),
  contactEmail: z.string().max(254),
});

export const POST = route(async (request) => {
  const user = await requireUser();
  const body = Body.parse(await request.json());
  const result = await getContainer().registerOrganisation({ userId: user.id, ...body });
  return ok(result, 201);
});
