import "server-only";
import { CompactSign, compactVerify, exportJWK, generateKeyPair, importJWK, type JWK } from "jose";
import type { KeyPair, KeyPairGenerator, SignatureVerifier, Signer } from "@/domain/ports/signing";

const ALG = "ES256";

export class JoseKeyPairGenerator implements KeyPairGenerator {
  async generate(): Promise<KeyPair> {
    const { publicKey, privateKey } = await generateKeyPair(ALG, { extractable: true });
    return {
      publicJwk: (await exportJWK(publicKey)) as JsonWebKey,
      privateJwk: (await exportJWK(privateKey)) as JsonWebKey,
    };
  }
}

export class JoseSigner implements Signer {
  async sign(payload: string, privateJwk: JsonWebKey, keyId: string): Promise<string> {
    const key = await importJWK(privateJwk as JWK, ALG);
    return new CompactSign(new TextEncoder().encode(payload))
      .setProtectedHeader({ alg: ALG, kid: keyId })
      .sign(key);
  }
}

export class JoseVerifier implements SignatureVerifier {
  async verify(jws: string, publicJwk: JsonWebKey, expectedPayload: string): Promise<boolean> {
    try {
      const key = await importJWK(publicJwk as JWK, ALG);
      const { payload } = await compactVerify(jws, key, { algorithms: [ALG] });
      return new TextDecoder().decode(payload) === expectedPayload;
    } catch {
      return false;
    }
  }
}
