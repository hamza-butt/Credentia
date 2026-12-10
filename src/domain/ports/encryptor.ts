export type EncryptedFile = {
  ciphertext: Uint8Array;
  /** The new random 32-byte key for this file; wrap it before storing. */
  fileKey: Uint8Array;
  /** base64 */
  iv: string;
  /** base64 */
  authTag: string;
};

/** AES-256-GCM file encryption with a fresh key per file. */
export interface Encryptor {
  /** `aad` binds the ciphertext to its credential ID. */
  encrypt(plaintext: Uint8Array, aad: string): EncryptedFile;
  /** Throws IntegrityError if the key, ciphertext, IV, tag or AAD do not match. */
  decrypt(file: EncryptedFile, aad: string): Uint8Array;
}
