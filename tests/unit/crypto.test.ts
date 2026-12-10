import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { IntegrityError } from "@/domain/errors/domain-error";
import { AesGcmEncryptor } from "@/infrastructure/crypto/aes-gcm-encryptor";
import { MasterKeyWrapper } from "@/infrastructure/crypto/master-key-wrapper";
import { NodeHasher } from "@/infrastructure/crypto/node-hasher";
import { RandomTokenGenerator } from "@/infrastructure/crypto/random-token-generator";

const hasher = new NodeHasher();
const masterKey = () => randomBytes(32).toString("base64");

describe("NodeHasher", () => {
  it("matches the SHA-256 test vector", () => {
    expect(hasher.sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(hasher.sha256Hex(new TextEncoder().encode("abc"))).toBe(hasher.sha256Hex("abc"));
  });

  it("compares digests", () => {
    const a = hasher.sha256Hex("a");
    expect(hasher.equalHex(a, a)).toBe(true);
    expect(hasher.equalHex(a, hasher.sha256Hex("b"))).toBe(false);
    expect(hasher.equalHex(a, a.slice(0, 10))).toBe(false);
    expect(hasher.equalHex("", "")).toBe(false);
  });
});

describe("AesGcmEncryptor", () => {
  const encryptor = new AesGcmEncryptor();
  const plaintext = new TextEncoder().encode("%PDF-1.7 the stamped certificate");
  const id = "CRED-UPT-MSC-2026-0087";

  it("round trips with a new key and IV every time", () => {
    const a = encryptor.encrypt(plaintext, id);
    const b = encryptor.encrypt(plaintext, id);
    expect(a.fileKey).toHaveLength(32);
    expect(Buffer.from(a.iv, "base64")).toHaveLength(12);
    expect(a.iv).not.toBe(b.iv);
    expect(Buffer.from(a.fileKey).equals(Buffer.from(b.fileKey))).toBe(false);
    expect(Buffer.from(a.ciphertext).includes(Buffer.from("certificate"))).toBe(false);
    expect(encryptor.decrypt(a, id)).toEqual(plaintext);
  });

  it("fails on a changed ciphertext, a wrong file key or a wrong credential ID", () => {
    const file = encryptor.encrypt(plaintext, id);
    const changed = file.ciphertext.slice();
    changed[0] ^= 1;
    expect(() => encryptor.decrypt({ ...file, ciphertext: changed }, id)).toThrow(IntegrityError);
    expect(() => encryptor.decrypt({ ...file, fileKey: randomBytes(32) }, id)).toThrow(IntegrityError);
    expect(() => encryptor.decrypt(file, "CRED-UPT-MSC-2026-0088")).toThrow(IntegrityError);
  });
});

describe("MasterKeyWrapper", () => {
  it("round trips a file key", () => {
    const wrapper = new MasterKeyWrapper(masterKey());
    const secret = randomBytes(32);
    const wrapped = wrapper.wrap(secret, "CRED-1");
    expect(wrapped).not.toContain(secret.toString("base64"));
    expect(Buffer.from(wrapper.unwrap(wrapped, "CRED-1")).equals(secret)).toBe(true);
  });

  it("fails with another master key, a changed value or another context", () => {
    const wrapper = new MasterKeyWrapper(masterKey());
    const wrapped = wrapper.wrap(randomBytes(32), "CRED-1");
    expect(() => new MasterKeyWrapper(masterKey()).unwrap(wrapped, "CRED-1")).toThrow(IntegrityError);
    const bytes = Buffer.from(wrapped, "base64");
    bytes[bytes.length - 1] ^= 1;
    expect(() => wrapper.unwrap(bytes.toString("base64"), "CRED-1")).toThrow(IntegrityError);
    expect(() => wrapper.unwrap(wrapped, "CRED-2")).toThrow(IntegrityError);
    expect(() => wrapper.unwrap("c2hvcnQ=", "CRED-1")).toThrow(IntegrityError);
  });

  it("refuses a master key that is not 32 bytes", () => {
    expect(() => new MasterKeyWrapper(undefined)).toThrow(/MASTER_KEY/);
    expect(() => new MasterKeyWrapper(randomBytes(16).toString("base64"))).toThrow(/MASTER_KEY/);
  });
});

describe("RandomTokenGenerator", () => {
  it("makes 32-byte base64url tokens", () => {
    const tokens = new RandomTokenGenerator();
    const token = tokens.shareToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(Buffer.from(token, "base64url")).toHaveLength(32);
    expect(tokens.shareToken()).not.toBe(token);
  });
});
