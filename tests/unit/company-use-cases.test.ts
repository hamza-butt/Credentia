import { beforeEach, describe, expect, it } from "vitest";
import { approveOrganisation } from "@/application/approve-organisation";
import { checkFile, checkId } from "@/application/check-document";
import { createShare } from "@/application/create-share";
import { issueCredential } from "@/application/issue-credential";
import { registerOrganisation } from "@/application/register-organisation";
import { renderSharePage } from "@/application/render-share-page";
import { revokeCredential } from "@/application/revoke-credential";
import { cancelShare } from "@/application/cancel-share";
import { viewShare } from "@/application/view-share";
import { Forbidden, InvalidInput, NotFound } from "@/domain/errors/domain-error";
import { testDeps, type TestDeps } from "./helpers/fakes";
import { samplePdf } from "./helpers/sample-pdf";

let deps: TestDeps;

async function issuer(userId: string, domain: string, name: string) {
  const { organisation } = await registerOrganisation(deps, { userId, type: "university", name, domain, contactEmail: `office@${domain}` });
  await approveOrganisation(deps, { actorUserId: "trust-user", organisationId: organisation.id });
  return organisation.id;
}

async function issue(actorUserId: string, title: string, holder = "anna@gmail.demo") {
  return issueCredential(deps, { actorUserId, pdf: await samplePdf([title]), recipientEmail: holder, recipientName: "Anna Schmidt", title, type: "degree" });
}

async function share(credentialIds: string[]) {
  return createShare(deps, { actorUserId: "anna", actorEmail: "anna@gmail.demo", credentialIds, recipient: "XYZ GmbH", expiresInDays: 2 });
}

const PASSED = { organisation: true, signature: true, file: true, ledger: true };

let uptId: string;
beforeEach(async () => {
  deps = testDeps();
  deps.trustAuthority.admins.add("trust-user");
  uptId = await issuer("upt-owner", "upt.ro", "Politehnica University of Timișoara");
  await issuer("nova-owner", "novasoftware.ro", "Nova Software SRL");
});

describe("viewShare", () => {
  it("shows every document verified with all four checks, and counts the open", async () => {
    const { credential: msc } = await issue("upt-owner", "MSc Software Engineering");
    const { credential: letter } = await issue("nova-owner", "Experience letter");
    const { share: created, token } = await share([msc.id, letter.id]);

    const view = await viewShare(deps, { token, countOpen: true });
    if (view.state !== "active") throw new Error(view.state);
    expect(view).toMatchObject({ recipient: "XYZ GmbH", sharedBy: "Anna Schmidt", watermark: "Shared with XYZ GmbH · 10 Dec 2026 · view only" });
    expect(view.documents.map((d) => [d.title, d.verification.result, d.verification.organisation?.name])).toEqual([
      ["MSc Software Engineering", "verified", "Politehnica University of Timișoara"],
      ["Experience letter", "verified", "Nova Software SRL"],
    ]);
    expect(view.documents[0].verification.checks).toEqual(PASSED);
    expect(view.documents[0].pages).toHaveLength(1);
    expect(JSON.stringify(view)).not.toMatch(/%PDF|pdfPath|wrappedFileKey|anna@gmail\.demo/);
    expect(deps.shares.rows.get(created.id)).toMatchObject({ openCount: 1, lastOpenedAt: deps.clock.now() });

    await viewShare(deps, { token, countOpen: false });
    expect(deps.shares.rows.get(created.id)?.openCount).toBe(1);
  });

  it("reports unknown, expired and cancelled URLs without their documents", async () => {
    const { credential } = await issue("upt-owner", "MSc Software Engineering");
    const { share: created, token } = await share([credential.id]);

    expect(await viewShare(deps, { token: "not-a-token", countOpen: true })).toEqual({ state: "unknown" });
    expect(await viewShare(deps, { token: "A".repeat(43), countOpen: true })).toEqual({ state: "unknown" });

    deps.clock.current = new Date("2026-12-12T09:00:00.000Z");
    expect(await viewShare(deps, { token, countOpen: true })).toEqual({
      state: "expired",
      recipient: "XYZ GmbH",
      sharedBy: "Anna Schmidt",
      expiresAt: created.expiresAt,
    });

    deps.clock.current = new Date("2026-12-11T09:00:00.000Z");
    await cancelShare(deps, { actorUserId: "anna", shareId: created.id });
    expect(await viewShare(deps, { token, countOpen: true })).toMatchObject({ state: "cancelled" });
    expect(deps.shares.rows.get(created.id)?.openCount).toBe(0);
  });

  it("shows a revoked document as revoked, the others stay verified", async () => {
    const { credential: msc } = await issue("upt-owner", "MSc Software Engineering");
    const { credential: letter } = await issue("nova-owner", "Experience letter");
    const { token } = await share([msc.id, letter.id]);
    await revokeCredential(deps, { actorUserId: "upt-owner", credentialId: msc.id });

    const view = await viewShare(deps, { token, countOpen: false });
    if (view.state !== "active") throw new Error(view.state);
    expect(view.documents[0].verification).toMatchObject({
      result: "revoked",
      checks: { ...PASSED, ledger: false },
      ledgerRecord: { status: "revoked" },
    });
    expect(view.documents[1].verification.result).toBe("verified");
  });

  it("marks a tampered stored file as not genuine", async () => {
    const { credential } = await issue("upt-owner", "MSc Software Engineering");
    const { token } = await share([credential.id]);
    const stored = await deps.storage.get(credential.pdfPath);
    stored[100] ^= 0xff;
    deps.storage.files.set(credential.pdfPath, stored);

    const view = await viewShare(deps, { token, countOpen: false });
    if (view.state !== "active") throw new Error(view.state);
    expect(view.documents[0].verification).toMatchObject({ result: "not_genuine", checks: { ...PASSED, file: false } });
    expect(view.documents[0].pages).toEqual([]);
  });

  it("marks documents of a rejected organisation as not genuine", async () => {
    const { credential } = await issue("upt-owner", "MSc Software Engineering");
    const { token } = await share([credential.id]);
    const upt = (await deps.organisations.findById(uptId))!;
    await deps.organisations.save({ ...upt, status: "rejected", rejectionReason: "Domain not owned" });

    const view = await viewShare(deps, { token, countOpen: false });
    if (view.state !== "active") throw new Error(view.state);
    expect(view.documents[0].verification).toMatchObject({ result: "not_genuine", checks: { organisation: false } });
  });

  it("marks everything not genuine when the ledger chain was edited", async () => {
    const { credential } = await issue("upt-owner", "MSc Software Engineering");
    const { token } = await share([credential.id]);
    deps.ledger.records[0].status = "revoked";

    const view = await viewShare(deps, { token, countOpen: false });
    if (view.state !== "active") throw new Error(view.state);
    expect(view.documents[0].verification).toMatchObject({ result: "not_genuine", chainIntact: false, checks: { ledger: false } });
  });
});

describe("renderSharePage", () => {
  it("renders a watermarked PNG for a document in an active share only", async () => {
    const { credential: msc } = await issue("upt-owner", "MSc Software Engineering");
    const { credential: bsc } = await issue("upt-owner", "BSc Computer Science");
    const { token } = await share([msc.id]);

    const png = await renderSharePage(deps, { token, credentialId: msc.id, pageNumber: 1 });
    expect(Buffer.from(png.subarray(1, 4)).toString()).toBe("PNG");

    await expect(renderSharePage(deps, { token, credentialId: bsc.id, pageNumber: 1 })).rejects.toThrow(NotFound);
    await expect(renderSharePage(deps, { token, credentialId: msc.id, pageNumber: 2 })).rejects.toThrow(NotFound);
    await expect(renderSharePage(deps, { token: "B".repeat(43), credentialId: msc.id, pageNumber: 1 })).rejects.toThrow(NotFound);

    deps.clock.current = new Date("2026-12-12T09:00:01.000Z");
    await expect(renderSharePage(deps, { token, credentialId: msc.id, pageNumber: 1 })).rejects.toThrow(Forbidden);
  });
});

describe("checkFile and checkId", () => {
  it("finds an issued file by its fingerprint, never revealing the holder's email", async () => {
    const { credential, stampedPdf } = await issue("upt-owner", "MSc Software Engineering");
    const outcome = await checkFile(deps, { sha256: deps.hasher.sha256Hex(stampedPdf).toUpperCase() });
    expect(outcome).toMatchObject({ found: true, credentialId: credential.id, title: "MSc Software Engineering" });
    if (!outcome.found) throw new Error("not found");
    expect(outcome.verification).toMatchObject({ result: "verified", checks: PASSED });
    expect(JSON.stringify(outcome)).not.toContain("anna@gmail.demo");
  });

  it("does not know a changed file, and reports revocation", async () => {
    const { credential, stampedPdf } = await issue("upt-owner", "MSc Software Engineering");
    const changed = stampedPdf.slice();
    changed[changed.length - 10] ^= 0x01;
    expect(await checkFile(deps, { sha256: deps.hasher.sha256Hex(changed) })).toEqual({ found: false });
    await expect(checkFile(deps, { sha256: "not-a-hash" })).rejects.toThrow(InvalidInput);

    await revokeCredential(deps, { actorUserId: "upt-owner", credentialId: credential.id });
    const outcome = await checkFile(deps, { sha256: credential.fingerprint });
    expect(outcome.found && outcome.verification.result).toBe("revoked");
  });

  it("checks by certificate ID without a file (check 3 is not run)", async () => {
    const { credential } = await issue("upt-owner", "MSc Software Engineering");
    const outcome = await checkId(deps, { credentialId: ` ${credential.id.toLowerCase()} ` });
    expect(outcome.found && outcome.verification).toMatchObject({ result: "verified", checks: { ...PASSED, file: null } });
    expect(await checkId(deps, { credentialId: "CRED-NOPE-0001" })).toEqual({ found: false });
  });
});
