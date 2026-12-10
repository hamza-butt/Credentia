import { beforeEach, describe, expect, it } from "vitest";
import { approveOrganisation } from "@/application/approve-organisation";
import { getAccount, homePathFor } from "@/application/get-account";
import { issueCredential } from "@/application/issue-credential";
import { listOrganisationCredentials } from "@/application/list-organisation-credentials";
import { listOrganisationsForReview } from "@/application/list-organisations-for-review";
import { previewPdf } from "@/application/preview-pdf";
import { registerOrganisation } from "@/application/register-organisation";
import { rejectOrganisation } from "@/application/reject-organisation";
import { revokeCredential } from "@/application/revoke-credential";
import { Forbidden, InvalidInput, InvalidState } from "@/domain/errors/domain-error";
import { testDeps, type TestDeps } from "./helpers/fakes";
import { samplePdf } from "./helpers/sample-pdf";

let deps: TestDeps;
const register = (userId: string, name: string, domain: string, contactEmail = `office@${domain}`) =>
  registerOrganisation(deps, { userId, type: "university", name, domain, contactEmail }).then((r) => r.organisation);

beforeEach(() => {
  deps = testDeps();
  deps.trustAuthority.admins.add("trust-user");
});

describe("rejectOrganisation", () => {
  it("rejects a pending organisation with a reason and creates no keys", async () => {
    const academy = await register("academy-owner", "Timișoara Coding Academy", "codingacademy.ro");
    const rejected = await rejectOrganisation(deps, { actorUserId: "trust-user", organisationId: academy.id, reason: " Domain could not be confirmed. " });
    expect(rejected).toMatchObject({ status: "rejected", rejectionReason: "Domain could not be confirmed.", did: null });
    expect((await deps.organisations.findById(academy.id))!.privateJwkWrapped).toBeNull();
    expect(rejected).not.toHaveProperty("privateJwkWrapped");
  });

  it("needs the trust authority, a reason and a pending organisation", async () => {
    const academy = await register("academy-owner", "Timișoara Coding Academy", "codingacademy.ro");
    await expect(rejectOrganisation(deps, { actorUserId: "academy-owner", organisationId: academy.id, reason: "No." })).rejects.toThrow(Forbidden);
    await expect(rejectOrganisation(deps, { actorUserId: "trust-user", organisationId: academy.id, reason: " " })).rejects.toThrow(InvalidInput);
    await approveOrganisation(deps, { actorUserId: "trust-user", organisationId: academy.id });
    await expect(rejectOrganisation(deps, { actorUserId: "trust-user", organisationId: academy.id, reason: "Too late" })).rejects.toThrow(InvalidState);
  });
});

describe("listOrganisationsForReview", () => {
  it("groups organisations, oldest pending first, with the domain hint and without keys", async () => {
    const first = await register("a", "First Academy", "first.ro", "someone@gmail.com");
    const second = await register("b", "Second Academy", "second.ro");
    const upt = await register("c", "UPT", "upt.ro");
    await approveOrganisation(deps, { actorUserId: "trust-user", organisationId: upt.id });

    const review = await listOrganisationsForReview(deps, { actorUserId: "trust-user" });
    expect(review.pending.map((o) => o.id)).toEqual([first.id, second.id]);
    expect(review.pending[0].contactMatchesDomain).toBe(false);
    expect(review.verified.map((o) => o.id)).toEqual([upt.id]);
    expect(JSON.stringify(review)).not.toContain("privateJwk");
    await expect(listOrganisationsForReview(deps, { actorUserId: "a" })).rejects.toThrow(Forbidden);
  });
});

describe("getAccount", () => {
  it("tells the trust authority, organisations and holders apart", async () => {
    await register("upt-owner", "UPT", "upt.ro");
    expect(homePathFor(await getAccount(deps, { userId: "trust-user" }))).toBe("/trust");
    expect(homePathFor(await getAccount(deps, { userId: "upt-owner" }))).toBe("/org");
    expect(homePathFor(await getAccount(deps, { userId: "anna" }))).toBe("/me");
  });
});

describe("listOrganisationCredentials and previewPdf", () => {
  it("lists only the organisation's own documents with counts, without secrets", async () => {
    const upt = await register("upt-owner", "UPT", "upt.ro");
    const nova = await register("nova-owner", "Nova", "novasoftware.ro");
    for (const o of [upt, nova]) await approveOrganisation(deps, { actorUserId: "trust-user", organisationId: o.id });
    const pdf = await samplePdf();
    const base = { pdf, recipientEmail: "anna@gmail.demo", recipientName: "Anna", title: "Doc", type: "certificate" as const };
    const a = await issueCredential(deps, { ...base, actorUserId: "upt-owner" });
    await issueCredential(deps, { ...base, actorUserId: "upt-owner" });
    await issueCredential(deps, { ...base, actorUserId: "nova-owner" });
    await revokeCredential(deps, { actorUserId: "upt-owner", credentialId: a.credential.id });

    const result = await listOrganisationCredentials(deps, { actorUserId: "upt-owner" });
    expect(result.counts).toEqual({ issued: 2, valid: 1, revoked: 1 });
    expect(result.credentials.every((c) => c.id.startsWith("CRED-UPT-"))).toBe(true);
    expect(JSON.stringify(result)).not.toMatch(/wrappedFileKey|pdfPath|signature/);
    await expect(listOrganisationCredentials(deps, { actorUserId: "anna" })).rejects.toThrow(Forbidden);
  });

  it("previews page count and a thumbnail only for a verified organisation", async () => {
    const upt = await register("upt-owner", "UPT", "upt.ro");
    const pdf = await samplePdf(["One", "Two", "Three"]);
    await expect(previewPdf(deps, { actorUserId: "upt-owner", pdf })).rejects.toThrow(Forbidden);
    await approveOrganisation(deps, { actorUserId: "trust-user", organisationId: upt.id });

    const preview = await previewPdf(deps, { actorUserId: "upt-owner", pdf });
    expect(preview.pageCount).toBe(3);
    expect(Buffer.from(preview.thumbnailPng).subarray(1, 4).toString()).toBe("PNG");
    await expect(previewPdf(deps, { actorUserId: "upt-owner", pdf: new TextEncoder().encode("%PDF-junk") })).rejects.toThrow(InvalidInput);
  });
});
