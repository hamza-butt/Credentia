import { InvalidInput } from "@/domain/errors/domain-error";
import type { OrganisationStatus, OrganisationType } from "@/domain/value-objects/kinds";

export type Organisation = {
  id: string;
  type: OrganisationType;
  name: string;
  domain: string;
  contactEmail: string;
  ownerUserId: string;
  status: OrganisationStatus;
  rejectionReason: string | null;
  /** Set on approval, with the key pair. */
  did: string | null;
  publicJwk: JsonWebKey | null;
  /** Private JWK wrapped with the master key; unwrapped only in memory to sign. */
  privateJwkWrapped: string | null;
  verifiedAt: Date | null;
  createdAt: Date;
};

/** did:web identifier for an organisation's website domain, e.g. "did:web:upt.ro". */
export const didForDomain = (domain: string) => `did:web:${domain.trim().toLowerCase()}`;

/** JWS key ID: the organisation's DID plus its (only) key. */
export const keyIdForDid = (did: string) => `${did}#key-1`;

const DOMAIN_PATTERN = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/;

/** "https://www.UPT.ro/about" -> "upt.ro" */
export function normaliseDomain(raw: string): string {
  const domain = raw
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .replace(/^www\./, "")
    .replace(/[/?#:].*$/, "");
  if (!DOMAIN_PATTERN.test(domain)) throw new InvalidInput(`"${raw.trim()}" is not a website domain, like upt.ro.`);
  return domain;
}

/** For the hint on registration and review: is the contact email at the organisation's own domain? */
export function contactMatchesDomain(contactEmail: string, domain: string): boolean {
  const emailDomain = contactEmail.split("@")[1] ?? "";
  return emailDomain === domain || emailDomain.endsWith(`.${domain}`);
}

/** Short code used in credential IDs: "upt.ro" -> "UPT", "novasoftware.ro" -> "NOVA". */
export function organisationCode(domain: string): string {
  return (domain.split(".")[0].replace(/[^a-z0-9]/gi, "").slice(0, 4) || "ORG").toUpperCase();
}
