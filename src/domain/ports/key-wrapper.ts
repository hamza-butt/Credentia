/** Encrypts secrets (file keys, private keys) with the platform master key. */
export interface KeyWrapper {
  /** `context` (e.g. the credential or organisation ID) must be given again to unwrap. */
  wrap(secret: Uint8Array, context: string): string;
  /** Throws IntegrityError on a wrong master key, changed data or wrong context. */
  unwrap(wrapped: string, context: string): Uint8Array;
}
