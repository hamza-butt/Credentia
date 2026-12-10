import { type Credential, signedPayload } from "@/domain/entities/credential";
import { type LedgerRecord, verifyChain } from "@/domain/entities/ledger-record";
import type { Organisation } from "@/domain/entities/organisation";
import { IntegrityError } from "@/domain/errors/domain-error";
import type { Encryptor } from "@/domain/ports/encryptor";
import type { FileStorage } from "@/domain/ports/file-storage";
import type { Hasher } from "@/domain/ports/hasher";
import type { KeyWrapper } from "@/domain/ports/key-wrapper";
import type { LedgerRepository, OrganisationRepository } from "@/domain/ports/repositories";
import type { SignatureVerifier } from "@/domain/ports/signing";

export type VerificationResult = "verified" | "not_genuine" | "revoked";

/** The four checks of SPEC section 1, as data; the pages turn them into words. */
export type Verification = {
  result: VerificationResult;
  checks: {
    /** 1. The issuing organisation exists and is verified. */
    organisation: boolean;
    /** 2. The ES256 signature verifies with the organisation's public key over the canonical payload. */
    signature: boolean;
    /** 3. SHA-256 of the file equals the stored fingerprint; null when no file was looked at. */
    file: boolean | null;
    /** 4. The latest ledger record for the fingerprint says valid, and the whole chain is intact. */
    ledger: boolean;
  };
  organisation: { name: string; did: string | null; verifiedAt: Date | null } | null;
  /** The latest ledger record for this fingerprint. */
  ledgerRecord: { seq: number; status: "valid" | "revoked"; createdAt: Date } | null;
  chainIntact: boolean;
};

export type VerifyDeps = {
  organisations: OrganisationRepository;
  ledger: LedgerRepository;
  verifier: SignatureVerifier;
  hasher: Hasher;
};

/**
 * Runs the four checks. `fileFingerprint` is the SHA-256 of the file actually looked at, "unreadable" if the
 * stored file could not be decrypted, or null if no file was involved (a check by ID).
 */
export async function verifyCredential(
  deps: VerifyDeps,
  credential: Credential,
  fileFingerprint: string | "unreadable" | null,
): Promise<Verification> {
  const [organisation, chain] = await Promise.all([deps.organisations.findById(credential.organisationId), deps.ledger.listAll()]);
  return evaluate(deps, credential, organisation, chain, fileFingerprint);
}

async function evaluate(
  deps: VerifyDeps,
  credential: Credential,
  organisation: Organisation | null,
  // shortcut: the whole chain is re-hashed on every check; fine for thousands of records, add signed checkpoints beyond that.
  chain: LedgerRecord[],
  fileFingerprint: string | "unreadable" | null,
): Promise<Verification> {
  const organisationOk = organisation?.status === "verified" && organisation.did !== null;

  let signatureOk = false;
  if (organisation?.did && organisation.publicJwk) {
    const payload = signedPayload({
      credentialId: credential.id,
      fingerprint: credential.fingerprint,
      organisationDid: organisation.did,
      issuedAt: credential.issuedAt,
    });
    signatureOk = await deps.verifier.verify(credential.signature, organisation.publicJwk, payload).catch(() => false);
  }

  const fileOk =
    fileFingerprint === null ? null : fileFingerprint !== "unreadable" && deps.hasher.equalHex(fileFingerprint, credential.fingerprint);

  const chainIntact = verifyChain(deps.hasher, chain).intact;
  const latest = chain.findLast((r) => r.fingerprint === credential.fingerprint) ?? null;
  const ledgerOk = chainIntact && latest !== null && latest.status === "valid" && latest.organisationDid === organisation?.did;

  const genuine = organisationOk && signatureOk && fileOk !== false && chainIntact && latest !== null;
  const revoked = latest?.status === "revoked" || credential.status === "revoked";

  return {
    result: !genuine ? "not_genuine" : revoked ? "revoked" : "verified",
    checks: { organisation: organisationOk, signature: signatureOk, file: fileOk, ledger: ledgerOk },
    organisation: organisation ? { name: organisation.name, did: organisation.did, verifiedAt: organisation.verifiedAt } : null,
    ledgerRecord: latest ? { seq: latest.seq, status: latest.status, createdAt: latest.createdAt } : null,
    chainIntact,
  };
}

export type FileDeps = { storage: FileStorage; encryptor: Encryptor; keyWrapper: KeyWrapper };

/** Decrypts the stored file. Null if it cannot be decrypted (changed ciphertext, wrong key or wrong row). */
export async function readStoredPdf(deps: FileDeps, credential: Credential): Promise<Uint8Array | null> {
  try {
    const ciphertext = await deps.storage.get(credential.pdfPath);
    const fileKey = deps.keyWrapper.unwrap(credential.wrappedFileKey, credential.id);
    return deps.encryptor.decrypt({ ciphertext, fileKey, iv: credential.pdfIv, authTag: credential.pdfAuthTag }, credential.id);
  } catch (error) {
    if (error instanceof IntegrityError) return null;
    throw error;
  }
}
