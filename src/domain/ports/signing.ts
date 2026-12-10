export type KeyPair = { publicJwk: JsonWebKey; privateJwk: JsonWebKey };

/** ES256 (P-256) key pairs: an organisation's digital stamp. */
export interface KeyPairGenerator {
  generate(): Promise<KeyPair>;
}

export interface Signer {
  /** Compact JWS, ES256, header kid = keyId. */
  sign(payload: string, privateJwk: JsonWebKey, keyId: string): Promise<string>;
}

export interface SignatureVerifier {
  /** True only if the signature is valid for this key AND it signs exactly `expectedPayload`. */
  verify(jws: string, publicJwk: JsonWebKey, expectedPayload: string): Promise<boolean>;
}
