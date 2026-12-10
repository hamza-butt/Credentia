import { didForDomain, type Organisation } from "@/domain/entities/organisation";
import { Forbidden, InvalidState, NotFound } from "@/domain/errors/domain-error";
import type { Clock } from "@/domain/ports/clock";
import type { KeyWrapper } from "@/domain/ports/key-wrapper";
import type { OrganisationRepository, TrustAuthorityRepository } from "@/domain/ports/repositories";
import type { KeyPairGenerator } from "@/domain/ports/signing";

export type ApproveOrganisationDeps = {
  organisations: OrganisationRepository;
  trustAuthority: TrustAuthorityRepository;
  keyPairs: KeyPairGenerator;
  keyWrapper: KeyWrapper;
  clock: Clock;
};

/**
 * The trust authority verifies a pending organisation. Only now is its key pair (digital stamp) created;
 * the private key is stored wrapped with the master key, bound to the organisation ID.
 */
export async function approveOrganisation(
  deps: ApproveOrganisationDeps,
  input: { actorUserId: string; organisationId: string },
): Promise<Organisation> {
  if (!(await deps.trustAuthority.isTrustAdmin(input.actorUserId))) {
    throw new Forbidden("Only the trust authority can verify organisations.");
  }
  const organisation = await deps.organisations.findById(input.organisationId);
  if (!organisation) throw new NotFound("Organisation not found.");
  if (organisation.status !== "pending") {
    throw new InvalidState(`${organisation.name} is already ${organisation.status}.`);
  }

  const { publicJwk, privateJwk } = await deps.keyPairs.generate();
  const verified: Organisation = {
    ...organisation,
    status: "verified",
    did: didForDomain(organisation.domain),
    publicJwk,
    privateJwkWrapped: deps.keyWrapper.wrap(new TextEncoder().encode(JSON.stringify(privateJwk)), organisation.id),
    verifiedAt: deps.clock.now(),
  };
  await deps.organisations.save(verified);
  return verified;
}
