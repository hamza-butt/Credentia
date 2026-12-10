import type { CredentialStatus, CredentialType } from "@/domain/value-objects/kinds";
import type { Fingerprint } from "@/domain/value-objects/fingerprint";

export type Credential = {
  /** Readable ID, e.g. CRED-UPT-MSC-2026-0087. */
  id: string;
  organisationId: string;
  /** Lower-cased, trimmed: the link between the document and its holder. */
  holderEmail: string;
  holderName: string;
  title: string;
  type: CredentialType;
  issuedAt: Date;
  status: CredentialStatus;
  fingerprint: Fingerprint;
  /** Compact JWS (ES256) over the signed payload. */
  signature: string;
  pdfPath: string;
  pdfIv: string;
  pdfAuthTag: string;
  wrappedFileKey: string;
  pageCount: number;
  createdAt: Date;
};

export type SignedPayloadInput = {
  credentialId: string;
  fingerprint: string;
  organisationDid: string;
  issuedAt: Date;
};

/** The exact bytes that are signed: these keys in this order, no spaces (SPEC 5). */
export function signedPayload({ credentialId, fingerprint, organisationDid, issuedAt }: SignedPayloadInput): string {
  return JSON.stringify({ credentialId, fingerprint, organisationDid, issuedAt: issuedAt.toISOString() });
}

/** The footer line of the verification tag stamped onto every page. */
export function verificationTagText(organisationName: string, credentialId: string): string {
  return `Verified by CREDENTIA · issued by ${organisationName} · ${credentialId}`;
}

export const MAX_PDF_BYTES = 10 * 1024 * 1024;

const TYPE_CODES: Record<CredentialType, string> = {
  degree: "DEG",
  certificate: "CERT",
  experience_letter: "EXP",
  award: "AWD",
  other: "DOC",
};

/** "CRED-UPT-CERT-2026-0412" */
export function credentialIdFor(organisationCode: string, type: CredentialType, issuedAt: Date, serial: number): string {
  return `CRED-${organisationCode}-${TYPE_CODES[type]}-${issuedAt.getUTCFullYear()}-${String(serial).padStart(4, "0")}`;
}

export function isOwnedBy(credential: Pick<Credential, "holderEmail">, email: string): boolean {
  return credential.holderEmail === email.trim().toLowerCase();
}
