import { beforeEach, describe, expect, it } from "vitest";
import { approveOrganisation } from "@/application/approve-organisation";
import { createShare } from "@/application/create-share";
import { issueCredential } from "@/application/issue-credential";
import { registerOrganisation } from "@/application/register-organisation";
import { revokeCredential } from "@/application/revoke-credential";
import { signedPayload } from "@/domain/entities/credential";
import { verifyChain } from "@/domain/entities/ledger-record";
import {
  Forbidden,
  InvalidInput,
  InvalidState,
  NotFound,
  OrganisationNotVerified,
} from "@/domain/errors/domain-error";
import { testDeps, type TestDeps } from "./helpers/fakes";
import { pdfText } from "./helpers/pdf-text";
import { samplePdf } from "./helpers/sample-pdf";

let deps: TestDeps;
let pdf: Uint8Array;

async function verifiedOrganisation(userId: string, domain: string, name: string) {
  const { organisation } = await registerOrganisation(deps, { userId, type: "university", name, domain, contactEmail: `office@${domain}` });
  return approveOrganisation(deps, { actorUserId: "trust-user", organisationId: organisation.id });
}

const issueInput = () => ({
  actorUserId: "upt-owner",
  pdf,
  recipientEmail: "  Anna.Schmidt@Gmail.DEMO ",
  recipientName: "Anna Schmidt",
  title: "MSc Software Engineering",
  type: "degree" as const,
});

beforeEach(async () => {
  deps = testDeps();
  deps.trustAuthority.admins.add("trust-user");
  pdf = await samplePdf(["MSc Software Engineering"]);
  await verifiedOrganisation("upt-owner", "upt.ro", "Politehnica University of Timișoara");
});

describe("issueCredential", () => {
  it("stamps, signs, encrypts, stores, writes the ledger and delivers", async () => {
    const { credential, stampedPdf } = await issueCredential(deps, issueInput());
    const organisation = (await deps.organisations.findByOwner("upt-owner"))!;

    expect(credential.id).toMatch(/^CRED-UPT-DEG-2026-\d{4}$/);
    expect(credential).toMatchObject({ holderEmail: "anna.schmidt@gmail.demo", status: "valid", pageCount: 1 });
    expect((await pdfText(stampedPdf))[0]).toContain(`issued by Politehnica University of Timișoara · ${credential.id}`);

    // Fingerprint and signature cover the stamped file.
    expect(credential.fingerprint).toBe(deps.hasher.sha256Hex(stampedPdf));
    const payload = signedPayload({ credentialId: credential.id, fingerprint: credential.fingerprint, organisationDid: "did:web:upt.ro", issuedAt: credential.issuedAt });
    expect(await deps.verifier.verify(credential.signature, organisation.publicJwk!, payload)).toBe(true);

    // Only ciphertext is stored; the wrapped file key decrypts it back to the stamped PDF.
    const stored = await deps.storage.get(credential.pdfPath);
    expect(Buffer.from(stored).includes(Buffer.from("%PDF"))).toBe(false);
    const fileKey = deps.keyWrapper.unwrap(credential.wrappedFileKey, credential.id);
    const decrypted = deps.encryptor.decrypt({ ciphertext: stored, fileKey, iv: credential.pdfIv, authTag: credential.pdfAuthTag }, credential.id);
    expect(deps.hasher.sha256Hex(decrypted)).toBe(credential.fingerprint);

    expect(deps.ledger.records).toHaveLength(1);
    expect(deps.ledger.records[0]).toMatchObject({ fingerprint: credential.fingerprint, organisationDid: "did:web:upt.ro", status: "valid" });
    expect(verifyChain(deps.hasher, deps.ledger.records)).toEqual({ intact: true });
    expect(await deps.credentials.findById(credential.id)).toEqual(credential);
  });

  it("invites a recipient without an account to sign up with that email", async () => {
    await issueCredential(deps, issueInput());
    expect(deps.email.sent).toHaveLength(1);
    expect(deps.email.sent[0]).toMatchObject({
      to: "anna.schmidt@gmail.demo",
      link: "http://localhost:3000/register?email=anna.schmidt%40gmail.demo",
    });
  });

  it("tells a recipient with an account that the document is in their list", async () => {
    deps.accounts.emails.add("anna.schmidt@gmail.demo");
    await issueCredential(deps, issueInput());
    expect(deps.email.sent[0]).toMatchObject({ link: "http://localhost:3000/me" });
  });

  it("refuses an invalid email, a file that is not a PDF and empty fields", async () => {
    await expect(issueCredential(deps, { ...issueInput(), recipientEmail: "anna@gmail" })).rejects.toThrow(InvalidInput);
    await expect(issueCredential(deps, { ...issueInput(), pdf: new TextEncoder().encode("not a pdf") })).rejects.toThrow(InvalidInput);
    await expect(issueCredential(deps, { ...issueInput(), title: "  " })).rejects.toThrow(InvalidInput);
    expect(deps.credentials.rows.size).toBe(0);
    expect(deps.ledger.records).toHaveLength(0);
  });

  it("does not let a pending organisation or a plain account issue", async () => {
    await registerOrganisation(deps, { userId: "academy-owner", type: "training_provider", name: "Timișoara Coding Academy", domain: "codingacademy.ro", contactEmail: "office@codingacademy.ro" });
    await expect(issueCredential(deps, { ...issueInput(), actorUserId: "academy-owner" })).rejects.toThrow(OrganisationNotVerified);
    await expect(issueCredential(deps, { ...issueInput(), actorUserId: "anna" })).rejects.toThrow(Forbidden);
  });

  it("undoes the issue if the ledger write fails", async () => {
    deps.ledger.failNext = true;
    await expect(issueCredential(deps, issueInput())).rejects.toThrow("ledger unavailable");
    expect(deps.credentials.rows.size).toBe(0);
    expect(deps.storage.files.size).toBe(0);
    expect(deps.email.sent).toHaveLength(0);
  });

  it("uses the fixed ID and date given by the seed", async () => {
    const issuedAt = new Date("2026-07-03T09:00:00.000Z");
    const { credential } = await issueCredential(deps, { ...issueInput(), seed: { credentialId: "CRED-UPT-MSC-2026-0087", issuedAt } });
    expect(credential).toMatchObject({ id: "CRED-UPT-MSC-2026-0087", issuedAt });
    await expect(issueCredential(deps, { ...issueInput(), seed: { credentialId: "CRED-UPT-MSC-2026-0087", issuedAt } })).rejects.toThrow(InvalidState);
  });
});

describe("revokeCredential", () => {
  it("appends a revoked ledger record and marks the credential revoked", async () => {
    const { credential } = await issueCredential(deps, issueInput());
    deps.clock.current = new Date("2026-12-12T10:00:00.000Z");
    await revokeCredential(deps, { actorUserId: "upt-owner", credentialId: credential.id });

    expect((await deps.credentials.findById(credential.id))!.status).toBe("revoked");
    expect(deps.ledger.records.map((r) => r.status)).toEqual(["valid", "revoked"]);
    expect(deps.ledger.records[1]).toMatchObject({ fingerprint: credential.fingerprint, createdAt: deps.clock.current });
    expect(verifyChain(deps.hasher, deps.ledger.records)).toEqual({ intact: true });
    await expect(revokeCredential(deps, { actorUserId: "upt-owner", credentialId: credential.id })).rejects.toThrow(InvalidState);
  });

  it("only lets the issuing organisation revoke", async () => {
    const { credential } = await issueCredential(deps, issueInput());
    await verifiedOrganisation("nova-owner", "novasoftware.ro", "Nova Software SRL");
    await expect(revokeCredential(deps, { actorUserId: "nova-owner", credentialId: credential.id })).rejects.toThrow(NotFound);
    await expect(revokeCredential(deps, { actorUserId: "anna", credentialId: credential.id })).rejects.toThrow(Forbidden);
    expect(deps.ledger.records).toHaveLength(1);
  });
});

describe("createShare", () => {
  const shareInput = (credentialIds: string[]) => ({
    actorUserId: "anna",
    actorEmail: "Anna.Schmidt@gmail.demo",
    credentialIds,
    recipient: " XYZ GmbH ",
    expiresInDays: 2 as const,
  });

  it("shares several of the holder's documents; the token is returned once and only its hash is stored", async () => {
    const msc = (await issueCredential(deps, issueInput())).credential;
    const letter = (await issueCredential(deps, { ...issueInput(), title: "Experience letter", type: "experience_letter" })).credential;

    const { share, token, url } = await createShare(deps, shareInput([msc.id, letter.id, msc.id]));
    expect(share.id).toMatch(/^SHR-XYZ-[0-9A-F]{4}$/);
    expect(share).toMatchObject({ recipient: "XYZ GmbH", credentialIds: [msc.id, letter.id], revoked: false, openCount: 0 });
    expect(share.expiresAt).toEqual(new Date("2026-12-12T09:00:00.000Z"));
    expect(url).toBe(`http://localhost:3000/s/${token}`);

    const stored = deps.shares.rows.get(share.id)!;
    expect(stored.tokenHash).toBe(deps.hasher.sha256Hex(token));
    expect(JSON.stringify(stored)).not.toContain(token);
  });

  it("refuses documents that are not the holder's, revoked ones and bad input", async () => {
    const mine = (await issueCredential(deps, issueInput())).credential;
    const maxs = (await issueCredential(deps, { ...issueInput(), recipientEmail: "max.weber@gmail.demo" })).credential;

    await expect(createShare(deps, shareInput([mine.id, maxs.id]))).rejects.toThrow(NotFound);
    await expect(createShare(deps, shareInput(["CRED-NOPE-1"]))).rejects.toThrow(NotFound);
    await expect(createShare(deps, shareInput([]))).rejects.toThrow(InvalidInput);
    await expect(createShare(deps, { ...shareInput([mine.id]), expiresInDays: 3 as never })).rejects.toThrow(InvalidInput);
    await expect(createShare(deps, { ...shareInput([mine.id]), recipient: " " })).rejects.toThrow(InvalidInput);

    await revokeCredential(deps, { actorUserId: "upt-owner", credentialId: mine.id });
    await expect(createShare(deps, shareInput([mine.id]))).rejects.toThrow(InvalidState);
    expect(deps.shares.rows.size).toBe(0);
  });
});
