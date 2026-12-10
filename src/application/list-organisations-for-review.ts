import { Forbidden } from "@/domain/errors/domain-error";
import type { OrganisationRepository, TrustAuthorityRepository } from "@/domain/ports/repositories";
import { toOrganisationSummary } from "./views";

/** Trust authority: the review queue (oldest pending first) and the decided organisations. */
export async function listOrganisationsForReview(
  deps: { organisations: OrganisationRepository; trustAuthority: TrustAuthorityRepository },
  input: { actorUserId: string },
) {
  if (!(await deps.trustAuthority.isTrustAdmin(input.actorUserId))) {
    throw new Forbidden("Only the trust authority can review organisations.");
  }
  const all = (await deps.organisations.listAll()).map(toOrganisationSummary);
  return {
    pending: all.filter((o) => o.status === "pending").reverse(),
    verified: all.filter((o) => o.status === "verified"),
    rejected: all.filter((o) => o.status === "rejected"),
  };
}
