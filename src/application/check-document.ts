import { InvalidInput } from "@/domain/errors/domain-error";
import type { Credential } from "@/domain/entities/credential";
import type { CredentialRepository } from "@/domain/ports/repositories";
import { parseFingerprint } from "@/domain/value-objects/fingerprint";
import type { CredentialType } from "@/domain/value-objects/kinds";
import { type Verification, verifyCredential, type VerifyDeps } from "./verify-credential";

/** What anyone may learn about a document from its file or ID: never the holder's email. */
export type CheckOutcome =
  | { found: false }
  | { found: true; credentialId: string; title: string; type: CredentialType; issuedAt: Date; fingerprint: string; verification: Verification };

type Deps = VerifyDeps & { credentials: CredentialRepository };

const outcome = (credential: Credential, verification: Verification): CheckOutcome => ({
  found: true,
  credentialId: credential.id,
  title: credential.title,
  type: credential.type,
  issuedAt: credential.issuedAt,
  fingerprint: credential.fingerprint,
  verification,
});

/** Check a file by its SHA-256 (computed in the browser; the file never leaves the device). */
export async function checkFile(deps: Deps, input: { sha256: string }): Promise<CheckOutcome> {
  const fingerprint = parseFingerprint(input.sha256);
  const credential = await deps.credentials.findByFingerprint(fingerprint);
  if (!credential) return { found: false };
  return outcome(credential, await verifyCredential(deps, credential, fingerprint));
}

/** Check by certificate ID, as the QR code in the verification tag does. No file is involved, so check 3 is not run. */
export async function checkId(deps: Deps, input: { credentialId: string }): Promise<CheckOutcome> {
  const id = input.credentialId.trim().toUpperCase();
  if (!id || id.length > 64) throw new InvalidInput("Enter a certificate ID such as CRED-HSFU-MSC-2026-0087.");
  const credential = await deps.credentials.findById(id);
  if (!credential) return { found: false };
  return outcome(credential, await verifyCredential(deps, credential, null));
}
