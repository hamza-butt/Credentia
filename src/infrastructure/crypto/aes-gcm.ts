import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { IntegrityError } from "@/domain/errors/domain-error";

// AES-256-GCM primitives shared by the file encryptor and the master key wrapper.
export const IV_BYTES = 12;
export const TAG_BYTES = 16;

export function seal(key: Uint8Array, plaintext: Uint8Array, aad: string) {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key, iv, { authTagLength: TAG_BYTES });
  cipher.setAAD(Buffer.from(aad, "utf8"));
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  return { iv, ciphertext, authTag: cipher.getAuthTag() };
}

export function open(key: Uint8Array, iv: Uint8Array, ciphertext: Uint8Array, authTag: Uint8Array, aad: string) {
  try {
    const decipher = createDecipheriv("aes-256-gcm", key, iv, { authTagLength: TAG_BYTES });
    decipher.setAAD(Buffer.from(aad, "utf8"));
    decipher.setAuthTag(authTag);
    return new Uint8Array(Buffer.concat([decipher.update(ciphertext), decipher.final()]));
  } catch {
    // Wrong key, changed bytes, wrong AAD or malformed IV/tag: never say which.
    throw new IntegrityError("The encrypted data failed its integrity check.");
  }
}
