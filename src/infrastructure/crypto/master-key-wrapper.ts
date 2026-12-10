import "server-only";
import { IntegrityError } from "@/domain/errors/domain-error";
import type { KeyWrapper } from "@/domain/ports/key-wrapper";
import { IV_BYTES, TAG_BYTES, open, seal } from "./aes-gcm";

/** AES-256-GCM with MASTER_KEY. Wrapped form: base64(iv | tag | ciphertext). */
export class MasterKeyWrapper implements KeyWrapper {
  private readonly key: Buffer;

  /** @param masterKeyBase64 MASTER_KEY from the environment: 32 bytes, base64. */
  constructor(masterKeyBase64: string | undefined) {
    const key = Buffer.from(masterKeyBase64 ?? "", "base64");
    if (key.length !== 32) {
      throw new Error("MASTER_KEY must be 32 bytes, base64-encoded. Run `npm run keys` to create one.");
    }
    this.key = key;
  }

  wrap(secret: Uint8Array, context: string): string {
    const { iv, ciphertext, authTag } = seal(this.key, secret, context);
    return Buffer.concat([iv, authTag, ciphertext]).toString("base64");
  }

  unwrap(wrapped: string, context: string): Uint8Array {
    const bytes = Buffer.from(wrapped, "base64");
    if (bytes.length < IV_BYTES + TAG_BYTES) throw new IntegrityError("The wrapped key is malformed.");
    return open(
      this.key,
      bytes.subarray(0, IV_BYTES),
      bytes.subarray(IV_BYTES + TAG_BYTES),
      bytes.subarray(IV_BYTES, IV_BYTES + TAG_BYTES),
      context,
    );
  }
}
