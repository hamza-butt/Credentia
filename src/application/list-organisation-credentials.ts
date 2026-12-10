import { Forbidden } from "@/domain/errors/domain-error";
import type { CredentialRepository, OrganisationRepository } from "@/domain/ports/repositories";
import { toCredentialSummary, toOrganisationSummary } from "./views";

/** The organisation dashboard: its status, its documents and the counts for the summary tiles. */
export async function listOrganisationCredentials(
  deps: { organisations: OrganisationRepository; credentials: CredentialRepository },
  input: { actorUserId: string },
) {
  const organisation = await deps.organisations.findByOwner(input.actorUserId);
  if (!organisation) throw new Forbidden("This account has not registered an organisation.");
  const credentials = (await deps.credentials.listByOrganisation(organisation.id)).map(toCredentialSummary);
  const valid = credentials.filter((c) => c.status === "valid").length;
  return {
    organisation: toOrganisationSummary(organisation),
    credentials,
    counts: { issued: credentials.length, valid, revoked: credentials.length - valid },
  };
}
