import { shareState } from "@/domain/entities/share";
import { InvalidState, NotFound } from "@/domain/errors/domain-error";
import type { Clock } from "@/domain/ports/clock";
import type { ShareRepository } from "@/domain/ports/repositories";

/** The holder stops a shared URL from working. Cancelling twice is harmless. */
export async function cancelShare(deps: { shares: ShareRepository; clock: Clock }, input: { actorUserId: string; shareId: string }) {
  const share = await deps.shares.findById(input.shareId);
  if (!share || share.ownerUserId !== input.actorUserId) throw new NotFound("This shared URL was not found in your account.");
  const state = shareState(share, deps.clock.now());
  if (state === "expired") throw new InvalidState("This URL has already expired.");
  if (state === "active") await deps.shares.cancel(share.id);
  return { shareId: share.id, state: "cancelled" as const };
}
