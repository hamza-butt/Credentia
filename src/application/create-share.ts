import { isOwnedBy } from "@/domain/entities/credential";
import { type Share, shareExpiry, shareIdFor } from "@/domain/entities/share";
import { InvalidInput, InvalidState, NotFound } from "@/domain/errors/domain-error";
import type { Clock } from "@/domain/ports/clock";
import type { Hasher } from "@/domain/ports/hasher";
import type { CredentialRepository, ShareRepository } from "@/domain/ports/repositories";
import type { TokenGenerator } from "@/domain/ports/token-generator";
import { EXPIRY_DAYS, type ExpiryDays } from "@/domain/value-objects/kinds";

export type CreateShareInput = {
  actorUserId: string;
  /** The signed-in, confirmed email: it decides which documents are the actor's. */
  actorEmail: string;
  credentialIds: string[];
  recipient: string;
  expiresInDays: ExpiryDays;
};

/** The holder shares one or more of their documents. The token is returned here once and never stored. */
export async function createShare(
  deps: { credentials: CredentialRepository; shares: ShareRepository; hasher: Hasher; tokens: TokenGenerator; clock: Clock; appUrl: string },
  input: CreateShareInput,
): Promise<{ share: Share; token: string; url: string }> {
  const ids = [...new Set(input.credentialIds)];
  if (ids.length === 0 || ids.length > 20) throw new InvalidInput("Select between 1 and 20 documents.");
  const recipient = input.recipient.trim();
  if (recipient.length === 0 || recipient.length > 120) throw new InvalidInput("Enter the company's name.");
  if (!EXPIRY_DAYS.includes(input.expiresInDays)) throw new InvalidInput("Choose 1, 2, 7 or 30 days.");

  const credentials = await deps.credentials.findByIds(ids);
  // Someone else's document is reported exactly like a missing one.
  if (credentials.length !== ids.length || !credentials.every((c) => isOwnedBy(c, input.actorEmail))) {
    throw new NotFound("One or more documents were not found in your account.");
  }
  const revoked = credentials.find((c) => c.status === "revoked");
  if (revoked) throw new InvalidState(`"${revoked.title}" was revoked by its issuer and cannot be shared.`);

  const token = deps.tokens.shareToken();
  const now = deps.clock.now();
  const share: Share = {
    id: await newShareId(deps, recipient),
    ownerUserId: input.actorUserId,
    recipient,
    tokenHash: deps.hasher.sha256Hex(token),
    expiresAt: shareExpiry(now, input.expiresInDays),
    revoked: false,
    openCount: 0,
    lastOpenedAt: null,
    createdAt: now,
    credentialIds: ids,
  };
  await deps.shares.create(share);
  return { share, token, url: `${deps.appUrl}/s/${token}` };
}

async function newShareId(deps: { shares: ShareRepository; tokens: TokenGenerator }, recipient: string) {
  for (let attempt = 0; attempt < 10; attempt++) {
    const id = shareIdFor(recipient, deps.tokens.randomInt(0x10000));
    if (!(await deps.shares.exists(id))) return id;
  }
  throw new InvalidState("Could not create a share ID. Try again.");
}
