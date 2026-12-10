import { beforeEach, describe, expect, it } from "vitest";
import { approveOrganisation } from "@/application/approve-organisation";
import { cancelShare } from "@/application/cancel-share";
import { createShare } from "@/application/create-share";
import { downloadDocument } from "@/application/download-document";
import { issueCredential } from "@/application/issue-credential";
import { listMyDocuments } from "@/application/list-my-documents";
import { listMyShares } from "@/application/list-my-shares";
import { registerOrganisation } from "@/application/register-organisation";
import { IntegrityError, InvalidState, NotFound } from "@/domain/errors/domain-error";
import { testDeps, type TestDeps } from "./helpers/fakes";
import { samplePdf } from "./helpers/sample-pdf";

let deps: TestDeps;

async function issuer(userId: string, domain: string, name: string) {
  const { organisation } = await registerOrganisation(deps, { userId, type: "university", name, domain, contactEmail: `office@${domain}` });
  await approveOrganisation(deps, { actorUserId: "trust-user", organisationId: organisation.id });
}

const issue = async (actorUserId: string, recipientEmail: string, title: string) =>
  (
    await issueCredential(deps, {
      actorUserId,
      pdf: await samplePdf([title]),
      recipientEmail,
      recipientName: "Someone",
      title,
      type: "certificate",
    })
  ).credential;

beforeEach(async () => {
  deps = testDeps();
  deps.trustAuthority.admins.add("trust-user");
  await issuer("upt-owner", "upt.ro", "Politehnica University of Timișoara");
  await issuer("nova-owner", "novasoftware.ro", "Nova Software SRL");
});

describe("listMyDocuments", () => {
  it("lists only documents issued to the signed-in email, from every organisation", async () => {
    await issue("upt-owner", "anna@gmail.demo", "MSc Software Engineering");
    await issue("nova-owner", "anna@gmail.demo", "Experience letter");
    await issue("upt-owner", "max@gmail.demo", "Not Anna's");

    const documents = await listMyDocuments(deps, { actorEmail: " Anna@Gmail.DEMO " });
    expect(documents.map((d) => [d.title, d.organisation.name]).sort()).toEqual([
      ["Experience letter", "Nova Software SRL"],
      ["MSc Software Engineering", "Politehnica University of Timișoara"],
    ]);
    expect(documents[0]).not.toHaveProperty("wrappedFileKey");
    expect(documents[0]).not.toHaveProperty("pdfPath");
  });
});

describe("downloadDocument", () => {
  it("returns the decrypted, stamped PDF to its holder only", async () => {
    const msc = await issue("upt-owner", "anna@gmail.demo", "MSc Software Engineering");

    const { fileName, pdf } = await downloadDocument(deps, { actorEmail: "ANNA@gmail.demo", credentialId: msc.id });
    expect(fileName).toBe(`${msc.id}.pdf`);
    expect(deps.hasher.sha256Hex(pdf)).toBe(msc.fingerprint);

    await expect(downloadDocument(deps, { actorEmail: "max@gmail.demo", credentialId: msc.id })).rejects.toThrow(NotFound);
    await expect(downloadDocument(deps, { actorEmail: "anna@gmail.demo", credentialId: "CRED-NOPE" })).rejects.toThrow(NotFound);
  });

  it("refuses a stored file that was swapped for another one", async () => {
    const msc = await issue("upt-owner", "anna@gmail.demo", "MSc Software Engineering");
    const other = await issue("upt-owner", "anna@gmail.demo", "BSc Computer Science");
    // The ciphertext is bound to its credential ID, so moving files between rows fails to decrypt.
    deps.storage.files.set(msc.pdfPath, await deps.storage.get(other.pdfPath));
    await expect(downloadDocument(deps, { actorEmail: "anna@gmail.demo", credentialId: msc.id })).rejects.toThrow(IntegrityError);
  });
});

describe("listMyShares and cancelShare", () => {
  async function share(credentialIds: string[]) {
    return createShare(deps, { actorUserId: "anna", actorEmail: "anna@gmail.demo", credentialIds, recipient: "XYZ GmbH", expiresInDays: 2 });
  }

  it("lists the owner's shares with documents and state, never the token hash", async () => {
    const msc = await issue("upt-owner", "anna@gmail.demo", "MSc Software Engineering");
    const letter = await issue("nova-owner", "anna@gmail.demo", "Experience letter");
    const { share: created } = await share([msc.id, letter.id]);

    const shares = await listMyShares(deps, { actorUserId: "anna" });
    expect(shares).toHaveLength(1);
    expect(shares[0]).toMatchObject({ id: created.id, recipient: "XYZ GmbH", state: "active", openCount: 0 });
    expect(shares[0].documents.map((d) => d.title)).toEqual(["MSc Software Engineering", "Experience letter"]);
    expect(JSON.stringify(shares)).not.toContain(created.tokenHash);
    expect(await listMyShares(deps, { actorUserId: "max" })).toEqual([]);

    deps.clock.current = new Date("2026-12-13T09:00:00.000Z");
    expect((await listMyShares(deps, { actorUserId: "anna" }))[0].state).toBe("expired");
  });

  it("lets only the owner cancel an active share", async () => {
    const msc = await issue("upt-owner", "anna@gmail.demo", "MSc Software Engineering");
    const { share: created } = await share([msc.id]);

    await expect(cancelShare(deps, { actorUserId: "max", shareId: created.id })).rejects.toThrow(NotFound);
    expect(await cancelShare(deps, { actorUserId: "anna", shareId: created.id })).toEqual({ shareId: created.id, state: "cancelled" });
    expect(deps.shares.rows.get(created.id)?.revoked).toBe(true);
    // Cancelling again is harmless.
    await expect(cancelShare(deps, { actorUserId: "anna", shareId: created.id })).resolves.toMatchObject({ state: "cancelled" });

    const { share: later } = await share([msc.id]);
    deps.clock.current = new Date("2026-12-20T09:00:00.000Z");
    await expect(cancelShare(deps, { actorUserId: "anna", shareId: later.id })).rejects.toThrow(InvalidState);
  });
});
