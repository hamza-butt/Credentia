import { contactMatchesDomain, normaliseDomain, type Organisation } from "@/domain/entities/organisation";
import { InvalidInput, InvalidState } from "@/domain/errors/domain-error";
import type { OrganisationRepository } from "@/domain/ports/repositories";
import { normaliseEmail } from "@/domain/value-objects/email";
import { ORGANISATION_TYPES, type OrganisationType } from "@/domain/value-objects/kinds";

export type RegisterOrganisationInput = {
  userId: string;
  type: OrganisationType;
  name: string;
  domain: string;
  contactEmail: string;
};

/** A signed-in account registers its organisation. It starts pending and cannot issue until approved. */
export async function registerOrganisation(
  deps: { organisations: OrganisationRepository },
  input: RegisterOrganisationInput,
): Promise<{ organisation: Organisation; contactMatchesDomain: boolean }> {
  if (!ORGANISATION_TYPES.includes(input.type)) throw new InvalidInput("Choose university, company or training provider.");
  const name = input.name.trim();
  if (name.length < 2 || name.length > 200) throw new InvalidInput("Enter the organisation's full name.");
  const domain = normaliseDomain(input.domain);
  const contactEmail = normaliseEmail(input.contactEmail);

  if (await deps.organisations.findByOwner(input.userId)) {
    throw new InvalidState("This account has already registered an organisation.");
  }
  const organisation = await deps.organisations.create({
    type: input.type,
    name,
    domain,
    contactEmail,
    ownerUserId: input.userId,
  });
  return { organisation, contactMatchesDomain: contactMatchesDomain(contactEmail, domain) };
}
