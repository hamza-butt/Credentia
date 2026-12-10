import { shareState } from "@/domain/entities/share";
import type { Clock } from "@/domain/ports/clock";
import type { CredentialRepository, ShareRepository } from "@/domain/ports/repositories";
import type { ShareSummary } from "./views";

/** The holder's shared URLs, newest first, with their documents, state and open count. Never the token or its hash. */
export async function listMyShares(
  deps: { shares: ShareRepository; credentials: CredentialRepository; clock: Clock },
  input: { actorUserId: string },
): Promise<ShareSummary[]> {
  const shares = await deps.shares.listByOwner(input.actorUserId);
  const ids = [...new Set(shares.flatMap((s) => s.credentialIds))];
  const titles = new Map((await deps.credentials.findByIds(ids)).map((c) => [c.id, c.title]));
  const now = deps.clock.now();
  return shares.map((s) => ({
    id: s.id,
    recipient: s.recipient,
    state: shareState(s, now),
    expiresAt: s.expiresAt,
    createdAt: s.createdAt,
    openCount: s.openCount,
    lastOpenedAt: s.lastOpenedAt,
    documents: s.credentialIds.map((id) => ({ id, title: titles.get(id) ?? id })),
  }));
}
