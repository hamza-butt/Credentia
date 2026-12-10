import type { Credential } from "@/domain/entities/credential";
import type { LedgerRecord } from "@/domain/entities/ledger-record";
import type { Organisation } from "@/domain/entities/organisation";
import type { Share } from "@/domain/entities/share";
import type { CredentialStatus } from "@/domain/value-objects/kinds";

export type NewOrganisation = Pick<Organisation, "type" | "name" | "domain" | "contactEmail" | "ownerUserId">;

export interface OrganisationRepository {
  /** Throws InvalidState if the account or contact email already has an organisation. */
  create(organisation: NewOrganisation): Promise<Organisation>;
  findById(id: string): Promise<Organisation | null>;
  findByOwner(userId: string): Promise<Organisation | null>;
  /** Every organisation, newest first (trust authority review). */
  listAll(): Promise<Organisation[]>;
  /** Saves status, rejection reason, DID, keys and verifiedAt. Throws InvalidState if the DID is taken. */
  save(organisation: Organisation): Promise<void>;
}

export interface TrustAuthorityRepository {
  isTrustAdmin(userId: string): Promise<boolean>;
}

export interface AccountDirectory {
  /** Is there a signed-up account with this confirmed email? */
  hasConfirmedAccount(email: string): Promise<boolean>;
}

export interface CredentialRepository {
  exists(id: string): Promise<boolean>;
  create(credential: Credential): Promise<void>;
  /** Only to undo a half-finished issue. */
  remove(id: string): Promise<void>;
  findById(id: string): Promise<Credential | null>;
  findByIds(ids: readonly string[]): Promise<Credential[]>;
  findByFingerprint(fingerprint: string): Promise<Credential | null>;
  /** Newest first. */
  listByOrganisation(organisationId: string): Promise<Credential[]>;
  /** Every document issued to this (normalised) email, most recently issued first. */
  listByHolder(email: string): Promise<Credential[]>;
  setStatus(id: string, status: CredentialStatus): Promise<void>;
}

export interface ShareRepository {
  exists(id: string): Promise<boolean>;
  create(share: Share): Promise<void>;
  findById(id: string): Promise<Share | null>;
  findByTokenHash(tokenHash: string): Promise<Share | null>;
  /** Adds one to the open count and sets the last-opened time. */
  recordOpen(id: string, at: Date): Promise<void>;
  /** Newest first. */
  listByOwner(userId: string): Promise<Share[]>;
  /** Marks the share cancelled; its URL stops working. */
  cancel(id: string): Promise<void>;
}

export type NewLedgerRecord = Pick<LedgerRecord, "fingerprint" | "organisationDid" | "status" | "createdAt">;

export interface LedgerRepository {
  /** Appends to the end of the hash chain and returns the stored record. */
  append(record: NewLedgerRecord): Promise<LedgerRecord>;
  /** The whole chain, oldest first (to recompute every hash). */
  listAll(): Promise<LedgerRecord[]>;
}
