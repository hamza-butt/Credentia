import type { CredentialRepository, OrganisationRepository } from "@/domain/ports/repositories";
import { normaliseEmail } from "@/domain/value-objects/email";
import { type HolderDocument, toCredentialSummary } from "./views";

/** My documents: everything issued to the signed-in, confirmed email, from every organisation. */
export async function listMyDocuments(
  deps: { credentials: CredentialRepository; organisations: OrganisationRepository },
  input: { actorEmail: string },
): Promise<HolderDocument[]> {
  const credentials = await deps.credentials.listByHolder(normaliseEmail(input.actorEmail));
  const organisationIds = [...new Set(credentials.map((c) => c.organisationId))];
  const organisations = new Map(
    (await Promise.all(organisationIds.map((id) => deps.organisations.findById(id)))).flatMap((o) => (o ? [[o.id, o] as const] : [])),
  );
  return credentials.map((c) => {
    const organisation = organisations.get(c.organisationId);
    return { ...toCredentialSummary(c), organisation: { name: organisation?.name ?? "Unknown organisation", did: organisation?.did ?? null } };
  });
}
