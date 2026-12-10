import { Forbidden, InvalidInput, InvalidState, NotFound } from "@/domain/errors/domain-error";
import type { OrganisationRepository, TrustAuthorityRepository } from "@/domain/ports/repositories";
import { toOrganisationSummary } from "./views";

/** The trust authority rejects a pending registration, with a reason the organisation will see. No keys are made. */
export async function rejectOrganisation(
  deps: { organisations: OrganisationRepository; trustAuthority: TrustAuthorityRepository },
  input: { actorUserId: string; organisationId: string; reason: string },
) {
  if (!(await deps.trustAuthority.isTrustAdmin(input.actorUserId))) {
    throw new Forbidden("Only the trust authority can review organisations.");
  }
  const reason = input.reason.trim();
  if (reason.length < 3 || reason.length > 500) throw new InvalidInput("Give a short reason the organisation can act on.");
  const organisation = await deps.organisations.findById(input.organisationId);
  if (!organisation) throw new NotFound("Organisation not found.");
  if (organisation.status !== "pending") throw new InvalidState(`${organisation.name} is already ${organisation.status}.`);

  const rejected = { ...organisation, status: "rejected" as const, rejectionReason: reason };
  await deps.organisations.save(rejected);
  return toOrganisationSummary(rejected);
}
