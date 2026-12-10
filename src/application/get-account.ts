import type { OrganisationRepository, TrustAuthorityRepository } from "@/domain/ports/repositories";
import { toOrganisationSummary } from "./views";

/** What a signed-in account is: trust authority, an organisation (any status), or a document holder. */
export async function getAccount(
  deps: { organisations: OrganisationRepository; trustAuthority: TrustAuthorityRepository },
  input: { userId: string },
) {
  const [organisation, isTrustAdmin] = await Promise.all([
    deps.organisations.findByOwner(input.userId),
    deps.trustAuthority.isTrustAdmin(input.userId),
  ]);
  return { isTrustAdmin, organisation: organisation ? toOrganisationSummary(organisation) : null };
}

/** Where to land after signing in. */
export function homePathFor(account: { isTrustAdmin: boolean; organisation: unknown }): string {
  if (account.isTrustAdmin) return "/trust";
  if (account.organisation) return "/org";
  return "/me";
}
