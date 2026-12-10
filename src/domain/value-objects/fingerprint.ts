import { InvalidInput } from "@/domain/errors/domain-error";

/** SHA-256 of the stamped PDF, 64 lowercase hex characters. */
export type Fingerprint = string & { readonly __brand: "Fingerprint" };

export function parseFingerprint(raw: string): Fingerprint {
  const value = raw.trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(value)) throw new InvalidInput("A fingerprint is 64 hexadecimal characters.");
  return value as Fingerprint;
}
