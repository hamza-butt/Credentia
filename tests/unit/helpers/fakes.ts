import { randomUUID } from "node:crypto";
import type { Credential } from "@/domain/entities/credential";
import { GENESIS_HASH, ledgerHash, type LedgerRecord } from "@/domain/entities/ledger-record";
import type { Organisation } from "@/domain/entities/organisation";
import type { Share } from "@/domain/entities/share";
import { InvalidState } from "@/domain/errors/domain-error";
import type { Email } from "@/domain/ports/email-sender";
import type { Hasher } from "@/domain/ports/hasher";
import type {
  AccountDirectory,
  CredentialRepository,
  LedgerRepository,
  NewLedgerRecord,
  NewOrganisation,
  OrganisationRepository,
  ShareRepository,
  TrustAuthorityRepository,
} from "@/domain/ports/repositories";
import type { CredentialStatus } from "@/domain/value-objects/kinds";
import { AesGcmEncryptor } from "@/infrastructure/crypto/aes-gcm-encryptor";
import { JoseKeyPairGenerator, JoseSigner, JoseVerifier } from "@/infrastructure/crypto/jose-es256";
import { MasterKeyWrapper } from "@/infrastructure/crypto/master-key-wrapper";
import { NodeHasher } from "@/infrastructure/crypto/node-hasher";
import { RandomTokenGenerator } from "@/infrastructure/crypto/random-token-generator";
import { PdfLibStamper } from "@/infrastructure/pdf/pdf-lib-stamper";
import { PdfJsPageRenderer } from "@/infrastructure/pdf/pdfjs-page-renderer";

// In-memory versions of the ports. Crypto and PDF adapters are the real ones: they are local and fast.

export class InMemoryOrganisations implements OrganisationRepository {
  rows = new Map<string, Organisation>();
  constructor(private readonly clock: { now(): Date }) {}
  async create(input: NewOrganisation) {
    if ([...this.rows.values()].some((o) => o.ownerUserId === input.ownerUserId || o.contactEmail === input.contactEmail)) {
      throw new InvalidState("already registered");
    }
    const organisation: Organisation = {
      ...input,
      id: randomUUID(),
      status: "pending",
      rejectionReason: null,
      did: null,
      publicJwk: null,
      privateJwkWrapped: null,
      verifiedAt: null,
      createdAt: this.clock.now(),
    };
    this.rows.set(organisation.id, organisation);
    return { ...organisation };
  }
  async findById(id: string) {
    const row = this.rows.get(id);
    return row ? { ...row } : null;
  }
  async findByOwner(userId: string) {
    const row = [...this.rows.values()].find((o) => o.ownerUserId === userId);
    return row ? { ...row } : null;
  }
  async listAll() {
    return [...this.rows.values()].reverse().map((o) => ({ ...o }));
  }
  async save(organisation: Organisation) {
    this.rows.set(organisation.id, { ...organisation });
  }
}

export class InMemoryCredentials implements CredentialRepository {
  rows = new Map<string, Credential>();
  async exists(id: string) {
    return this.rows.has(id);
  }
  async create(credential: Credential) {
    if (this.rows.has(credential.id)) throw new InvalidState("duplicate");
    this.rows.set(credential.id, { ...credential });
  }
  async remove(id: string) {
    this.rows.delete(id);
  }
  async findById(id: string) {
    const row = this.rows.get(id);
    return row ? { ...row } : null;
  }
  async findByIds(ids: readonly string[]) {
    return ids.flatMap((id) => (this.rows.has(id) ? [{ ...this.rows.get(id)! }] : []));
  }
  async listByOrganisation(organisationId: string) {
    return [...this.rows.values()].filter((c) => c.organisationId === organisationId).reverse().map((c) => ({ ...c }));
  }
  async findByFingerprint(fingerprint: string) {
    const row = [...this.rows.values()].find((c) => c.fingerprint === fingerprint);
    return row ? { ...row } : null;
  }
  async listByHolder(email: string) {
    return [...this.rows.values()]
      .filter((c) => c.holderEmail === email)
      .sort((a, b) => b.issuedAt.getTime() - a.issuedAt.getTime())
      .map((c) => ({ ...c }));
  }
  async setStatus(id: string, status: CredentialStatus) {
    const row = this.rows.get(id);
    if (row) row.status = status;
  }
}

export class InMemoryShares implements ShareRepository {
  rows = new Map<string, Share>();
  async exists(id: string) {
    return this.rows.has(id);
  }
  async create(share: Share) {
    this.rows.set(share.id, structuredClone(share));
  }
  async findById(id: string) {
    const row = this.rows.get(id);
    return row ? structuredClone(row) : null;
  }
  async findByTokenHash(tokenHash: string) {
    const row = [...this.rows.values()].find((s) => s.tokenHash === tokenHash);
    return row ? structuredClone(row) : null;
  }
  async recordOpen(id: string, at: Date) {
    const row = this.rows.get(id);
    if (row) {
      row.openCount += 1;
      row.lastOpenedAt = at;
    }
  }
  async listByOwner(userId: string) {
    return [...this.rows.values()].filter((s) => s.ownerUserId === userId).reverse().map((s) => structuredClone(s));
  }
  async cancel(id: string) {
    const row = this.rows.get(id);
    if (row) row.revoked = true;
  }
}

export class InMemoryLedger implements LedgerRepository {
  records: LedgerRecord[] = [];
  failNext = false;
  constructor(private readonly hasher: Hasher) {}
  async append(input: NewLedgerRecord) {
    if (this.failNext) {
      this.failNext = false;
      throw new Error("ledger unavailable");
    }
    const prevHash = this.records.at(-1)?.hash ?? GENESIS_HASH;
    const record = { ...input, seq: this.records.length + 1, prevHash, hash: ledgerHash(this.hasher, { ...input, prevHash }) };
    this.records.push(record);
    return record;
  }
  async listAll() {
    return this.records.map((r) => ({ ...r }));
  }
}

export class InMemoryStorage {
  files = new Map<string, Uint8Array>();
  async put(path: string, bytes: Uint8Array) {
    this.files.set(path, bytes.slice());
  }
  async get(path: string) {
    const file = this.files.get(path);
    if (!file) throw new Error(`no file at ${path}`);
    return file.slice();
  }
  async remove(path: string) {
    this.files.delete(path);
  }
}

export class InMemoryOutbox {
  sent: Email[] = [];
  async send(email: Email) {
    this.sent.push(email);
  }
}

export class FakeAccounts implements AccountDirectory {
  emails = new Set<string>();
  async hasConfirmedAccount(email: string) {
    return this.emails.has(email);
  }
}

export class FakeTrustAuthority implements TrustAuthorityRepository {
  admins = new Set<string>();
  async isTrustAdmin(userId: string) {
    return this.admins.has(userId);
  }
}

export class FixedClock {
  constructor(public current = new Date("2026-12-10T09:00:00.000Z")) {}
  now() {
    return new Date(this.current);
  }
}

/** Everything a use case can need, wired with fakes. */
export function testDeps() {
  const clock = new FixedClock();
  const hasher = new NodeHasher();
  return {
    clock,
    hasher,
    organisations: new InMemoryOrganisations(clock),
    credentials: new InMemoryCredentials(),
    shares: new InMemoryShares(),
    ledger: new InMemoryLedger(hasher),
    storage: new InMemoryStorage(),
    email: new InMemoryOutbox(),
    accounts: new FakeAccounts(),
    trustAuthority: new FakeTrustAuthority(),
    keyPairs: new JoseKeyPairGenerator(),
    keyWrapper: new MasterKeyWrapper(Buffer.alloc(32, 7).toString("base64")),
    signer: new JoseSigner(),
    verifier: new JoseVerifier(),
    encryptor: new AesGcmEncryptor(),
    stamper: new PdfLibStamper(),
    renderer: new PdfJsPageRenderer(),
    tokens: new RandomTokenGenerator(),
    appUrl: "http://localhost:3000",
  };
}
export type TestDeps = ReturnType<typeof testDeps>;
