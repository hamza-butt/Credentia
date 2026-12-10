import "server-only";
import { randomBytes } from "node:crypto";
import type { EncryptedFile, Encryptor } from "@/domain/ports/encryptor";
import { open, seal } from "./aes-gcm";

/** A new random 32-byte key and 12-byte IV per file; the credential ID is the AAD. */
export class AesGcmEncryptor implements Encryptor {
  encrypt(plaintext: Uint8Array, aad: string): EncryptedFile {
    const fileKey = new Uint8Array(randomBytes(32));
    const { iv, ciphertext, authTag } = seal(fileKey, plaintext, aad);
    return {
      ciphertext: new Uint8Array(ciphertext),
      fileKey,
      iv: iv.toString("base64"),
      authTag: authTag.toString("base64"),
    };
  }

  decrypt(file: EncryptedFile, aad: string): Uint8Array {
    return open(
      file.fileKey,
      Buffer.from(file.iv, "base64"),
      file.ciphertext,
      Buffer.from(file.authTag, "base64"),
      aad,
    );
  }
}
