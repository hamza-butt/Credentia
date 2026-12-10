import { beforeEach, describe, expect, it } from "vitest";
import { approveOrganisation } from "@/application/approve-organisation";
import { registerOrganisation } from "@/application/register-organisation";
import { Forbidden, InvalidInput, InvalidState } from "@/domain/errors/domain-error";
import { testDeps, type TestDeps } from "./helpers/fakes";

let deps: TestDeps;
beforeEach(() => {
  deps = testDeps();
  deps.trustAuthority.admins.add("trust-user");
});

const upt = {
  userId: "upt-owner",
  type: "university" as const,
  name: " Politehnica University of Timișoara ",
  domain: "https://www.UPT.ro/",
  contactEmail: " Registrar@UPT.ro ",
};

describe("registerOrganisation", () => {
  it("registers a pending organisation without keys and normalises its fields", async () => {
    const { organisation, contactMatchesDomain } = await registerOrganisation(deps, upt);
    expect(organisation).toMatchObject({
      name: "Politehnica University of Timișoara",
      domain: "upt.ro",
      contactEmail: "registrar@upt.ro",
      status: "pending",
      did: null,
      publicJwk: null,
      privateJwkWrapped: null,
    });
    expect(contactMatchesDomain).toBe(true);
  });

  it("hints when the contact email is not at the organisation's domain", async () => {
    const result = await registerOrganisation(deps, { ...upt, contactEmail: "registrar@gmail.com" });
    expect(result.contactMatchesDomain).toBe(false);
  });

  it("refuses a second organisation for the same account, and bad input", async () => {
    await registerOrganisation(deps, upt);
    await expect(registerOrganisation(deps, { ...upt, contactEmail: "other@upt.ro" })).rejects.toThrow(InvalidState);
    await expect(registerOrganisation(deps, { ...upt, userId: "x", domain: "not a domain" })).rejects.toThrow(InvalidInput);
    await expect(registerOrganisation(deps, { ...upt, userId: "x", type: "bank" as never })).rejects.toThrow(InvalidInput);
  });
});

describe("approveOrganisation", () => {
  it("creates the key pair only on approval and stores the private key wrapped", async () => {
    const { organisation } = await registerOrganisation(deps, upt);
    const approved = await approveOrganisation(deps, { actorUserId: "trust-user", organisationId: organisation.id });

    expect(approved).toMatchObject({ status: "verified", did: "did:web:upt.ro" });
    expect(approved.verifiedAt).toEqual(deps.clock.now());
    expect(approved.publicJwk).toMatchObject({ kty: "EC", crv: "P-256" });
    expect(approved.publicJwk).not.toHaveProperty("d");
    expect(approved.privateJwkWrapped).not.toContain('"d"');
    const privateJwk = JSON.parse(new TextDecoder().decode(deps.keyWrapper.unwrap(approved.privateJwkWrapped!, organisation.id)));
    expect(privateJwk).toMatchObject({ kty: "EC", crv: "P-256", x: approved.publicJwk!.x });
    expect(await deps.organisations.findById(organisation.id)).toEqual(approved);
  });

  it("only lets the trust authority approve, and only pending organisations", async () => {
    const { organisation } = await registerOrganisation(deps, upt);
    await expect(approveOrganisation(deps, { actorUserId: "upt-owner", organisationId: organisation.id })).rejects.toThrow(Forbidden);
    await approveOrganisation(deps, { actorUserId: "trust-user", organisationId: organisation.id });
    await expect(approveOrganisation(deps, { actorUserId: "trust-user", organisationId: organisation.id })).rejects.toThrow(InvalidState);
  });
});
