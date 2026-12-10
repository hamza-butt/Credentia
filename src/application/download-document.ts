import { isOwnedBy } from "@/domain/entities/credential";
import { IntegrityError, NotFound } from "@/domain/errors/domain-error";
import type { Encryptor } from "@/domain/ports/encryptor";
import type { FileStorage } from "@/domain/ports/file-storage";
import type { Hasher } from "@/domain/ports/hasher";
import type { KeyWrapper } from "@/domain/ports/key-wrapper";
import type { CredentialRepository } from "@/domain/ports/repositories";

/** Download copy: the decrypted, stamped PDF, for its holder only. Anyone can check the copy by its QR code or on /check. */
export async function downloadDocument(
  deps: { credentials: CredentialRepository; storage: FileStorage; encryptor: Encryptor; keyWrapper: KeyWrapper; hasher: Hasher },
  input: { actorEmail: string; credentialId: string },
): Promise<{ fileName: string; pdf: Uint8Array }> {
  const credential = await deps.credentials.findById(input.credentialId);
  // Someone else's document is reported exactly like a missing one.
  if (!credential || !isOwnedBy(credential, input.actorEmail)) throw new NotFound("This document was not found in your account.");

  const ciphertext = await deps.storage.get(credential.pdfPath);
  const fileKey = deps.keyWrapper.unwrap(credential.wrappedFileKey, credential.id);
  const pdf = deps.encryptor.decrypt({ ciphertext, fileKey, iv: credential.pdfIv, authTag: credential.pdfAuthTag }, credential.id);
  if (!deps.hasher.equalHex(deps.hasher.sha256Hex(pdf), credential.fingerprint)) {
    throw new IntegrityError("The stored file does not match its fingerprint.");
  }
  return { fileName: `${credential.id}.pdf`, pdf };
}
