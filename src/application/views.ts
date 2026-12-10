import type { Credential } from "@/domain/entities/credential";
import { contactMatchesDomain, type Organisation } from "@/domain/entities/organisation";
import type { ShareState } from "@/domain/entities/share";

// What use cases hand to the presentation layer: never keys, signatures' secrets or storage details.

export type OrganisationSummary = Pick<
  Organisation,
  "id" | "type" | "name" | "domain" | "contactEmail" | "status" | "rejectionReason" | "did" | "verifiedAt" | "createdAt"
> & { contactMatchesDomain: boolean };

export const toOrganisationSummary = (o: Organisation): OrganisationSummary => ({
  id: o.id,
  type: o.type,
  name: o.name,
  domain: o.domain,
  contactEmail: o.contactEmail,
  status: o.status,
  rejectionReason: o.rejectionReason,
  did: o.did,
  verifiedAt: o.verifiedAt,
  createdAt: o.createdAt,
  contactMatchesDomain: contactMatchesDomain(o.contactEmail, o.domain),
});

export type CredentialSummary = Pick<
  Credential,
  "id" | "holderEmail" | "holderName" | "title" | "type" | "issuedAt" | "status" | "fingerprint" | "pageCount"
>;

export const toCredentialSummary = (c: Credential): CredentialSummary => ({
  id: c.id,
  holderEmail: c.holderEmail,
  holderName: c.holderName,
  title: c.title,
  type: c.type,
  issuedAt: c.issuedAt,
  status: c.status,
  fingerprint: c.fingerprint,
  pageCount: c.pageCount,
});

/** A document on My documents: the credential plus who issued it. */
export type HolderDocument = CredentialSummary & { organisation: { name: string; did: string | null } };

/** A shared URL as its owner sees it. */
export type ShareSummary = {
  id: string;
  recipient: string;
  state: ShareState;
  expiresAt: Date;
  createdAt: Date;
  openCount: number;
  lastOpenedAt: Date | null;
  documents: { id: string; title: string }[];
};
