export interface Hasher {
  /** SHA-256 as 64 lowercase hex characters. Strings are hashed as UTF-8. */
  sha256Hex(data: Uint8Array | string): string;
  /** Constant-time comparison of two hex digests. */
  equalHex(a: string, b: string): boolean;
}
