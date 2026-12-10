import { Forbidden, InvalidState, NotFound } from "@/domain/errors/domain-error";
import type { Clock } from "@/domain/ports/clock";
import type { CredentialRepository, LedgerRepository, OrganisationRepository } from "@/domain/ports/repositories";

/** The issuing organisation revokes one of its documents. Every shared URL then shows Revoked. */
export async function revokeCredential(
  deps: {
    organisations: OrganisationRepository;
    credentials: CredentialRepository;
    ledger: LedgerRepository;
    clock: Clock;
  },
  input: { actorUserId: string; credentialId: string },
) {
  const organisation = await deps.organisations.findByOwner(input.actorUserId);
  if (!organisation?.did) throw new Forbidden("Only the issuing organisation can revoke a document.");
  const credential = await deps.credentials.findById(input.credentialId);
  // Another organisation's document looks the same as a missing one.
  if (!credential || credential.organisationId !== organisation.id) throw new NotFound("Document not found.");
  if (credential.status === "revoked") throw new InvalidState(`${credential.id} is already revoked.`);

  // Ledger first: it is what verification trusts, so a failure afterwards still leaves the document revoked.
  const record = await deps.ledger.append({
    fingerprint: credential.fingerprint,
    organisationDid: organisation.did,
    status: "revoked",
    createdAt: deps.clock.now(),
  });
  await deps.credentials.setStatus(credential.id, "revoked");
  return { credential: { ...credential, status: "revoked" as const }, ledgerRecord: record };
}
