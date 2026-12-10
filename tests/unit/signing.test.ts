import { describe, expect, it } from "vitest";
import { decodeProtectedHeader } from "jose";
import { keyIdForDid } from "@/domain/entities/organisation";
import { signedPayload } from "@/domain/entities/credential";
import { JoseKeyPairGenerator, JoseSigner, JoseVerifier } from "@/infrastructure/crypto/jose-es256";

const generator = new JoseKeyPairGenerator();
const signer = new JoseSigner();
const verifier = new JoseVerifier();

const payload = signedPayload({
  credentialId: "CRED-UPT-MSC-2026-0087",
  fingerprint: "9e07".padEnd(64, "a"),
  organisationDid: "did:web:upt.ro",
  issuedAt: new Date("2026-07-03T09:00:00.000Z"),
});

describe("signed payload", () => {
  it("has the keys in the agreed order, without spaces", () => {
    expect(payload).toBe(
      `{"credentialId":"CRED-UPT-MSC-2026-0087","fingerprint":"${"9e07".padEnd(64, "a")}","organisationDid":"did:web:upt.ro","issuedAt":"2026-07-03T09:00:00.000Z"}`,
    );
  });
});

describe("ES256 key pair, signer and verifier", () => {
  it("verifies a valid signature and sets the key ID", async () => {
    const { publicJwk, privateJwk } = await generator.generate();
    expect(publicJwk).toMatchObject({ kty: "EC", crv: "P-256" });
    expect(publicJwk).not.toHaveProperty("d");
    expect(privateJwk).toHaveProperty("d");

    const jws = await signer.sign(payload, privateJwk, keyIdForDid("did:web:upt.ro"));
    expect(decodeProtectedHeader(jws)).toEqual({ alg: "ES256", kid: "did:web:upt.ro#key-1" });
    expect(await verifier.verify(jws, publicJwk, payload)).toBe(true);
  });

  it("fails for a changed fingerprint or another organisation's key", async () => {
    const upt = await generator.generate();
    const nova = await generator.generate();
    const jws = await signer.sign(payload, upt.privateJwk, "did:web:upt.ro#key-1");

    expect(await verifier.verify(jws, upt.publicJwk, payload.replace("9e07", "9e08"))).toBe(false);
    expect(await verifier.verify(jws, nova.publicJwk, payload)).toBe(false);

    const [header, body, signature] = jws.split(".");
    const forged = Buffer.from(payload.replace("9e07", "9e08")).toString("base64url");
    expect(await verifier.verify(`${header}.${forged}.${signature}`, upt.publicJwk, payload.replace("9e07", "9e08"))).toBe(false);
    expect(await verifier.verify(`${header}.${body}`, upt.publicJwk, payload)).toBe(false);
  });
});
