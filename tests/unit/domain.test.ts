import { describe, expect, it } from "vitest";
import { verificationTagText } from "@/domain/entities/credential";
import { didForDomain } from "@/domain/entities/organisation";
import { shareState } from "@/domain/entities/share";
import { InvalidInput } from "@/domain/errors/domain-error";
import { normaliseEmail } from "@/domain/value-objects/email";
import { parseFingerprint } from "@/domain/value-objects/fingerprint";

describe("normaliseEmail", () => {
  it("lower-cases and trims", () => {
    expect(normaliseEmail("  Anna.Schmidt@Gmail.DEMO ")).toBe("anna.schmidt@gmail.demo");
  });
  it("rejects what is not an email", () => {
    for (const bad of ["", "anna", "anna@gmail", "anna @gmail.demo", "@gmail.demo"]) {
      expect(() => normaliseEmail(bad)).toThrow(InvalidInput);
    }
  });
});

describe("parseFingerprint", () => {
  it("accepts 64 hex characters, in any case", () => {
    expect(parseFingerprint("A".repeat(64))).toBe("a".repeat(64));
    expect(() => parseFingerprint("a".repeat(63))).toThrow(InvalidInput);
    expect(() => parseFingerprint("g".repeat(64))).toThrow(InvalidInput);
  });
});

describe("shareState", () => {
  const expiresAt = new Date("2026-12-17T09:00:00Z");
  it("is active until it expires, and cancelled wins", () => {
    expect(shareState({ expiresAt, revoked: false }, new Date("2026-12-17T08:59:59Z"))).toBe("active");
    expect(shareState({ expiresAt, revoked: false }, expiresAt)).toBe("expired");
    expect(shareState({ expiresAt, revoked: true }, new Date("2026-12-10T00:00:00Z"))).toBe("cancelled");
  });
});

describe("organisation and tag helpers", () => {
  it("builds the DID and the verification tag line", () => {
    expect(didForDomain(" UPT.ro ")).toBe("did:web:upt.ro");
    expect(verificationTagText("Politehnica University of Timișoara", "CRED-UPT-MSC-2026-0087")).toBe(
      "Verified by CREDENTIA · issued by Politehnica University of Timișoara · CRED-UPT-MSC-2026-0087",
    );
  });
});
