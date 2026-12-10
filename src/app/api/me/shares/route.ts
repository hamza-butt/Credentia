import { z } from "zod";
import { getContainer } from "@/composition/container";
import { EXPIRY_DAYS, type ExpiryDays } from "@/domain/value-objects/kinds";
import { ok, requireUser, route } from "../../_lib/http";

const Body = z.object({
  credentialIds: z.array(z.string().max(64)).min(1, "Select at least one document.").max(20),
  recipient: z.string().max(120),
  expiresInDays: z.custom<ExpiryDays>((v) => EXPIRY_DAYS.includes(v as ExpiryDays), "Choose 1, 2, 7 or 30 days."),
});

export const GET = route(async () => {
  const user = await requireUser();
  return ok({ shares: await getContainer().listMyShares({ actorUserId: user.id }) });
});

/** The token is only ever in this response (inside `url`); only its hash is stored. */
export const POST = route(async (request) => {
  const user = await requireUser();
  const body = Body.parse(await request.json());
  const { share, url } = await getContainer().createShare({ actorUserId: user.id, actorEmail: user.email, ...body });
  return ok({ shareId: share.id, url, recipient: share.recipient, expiresAt: share.expiresAt }, 201);
});
