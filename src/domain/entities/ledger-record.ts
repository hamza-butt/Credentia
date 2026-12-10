import type { Hasher } from "@/domain/ports/hasher";
import type { CredentialStatus } from "@/domain/value-objects/kinds";

/** One append-only ledger entry. Revoking appends a new record; records are never changed. */
export type LedgerRecord = {
  seq: number;
  fingerprint: string;
  organisationDid: string;
  status: CredentialStatus;
  createdAt: Date;
  prevHash: string;
  hash: string;
};

/** prev_hash of the first record. */
export const GENESIS_HASH = "0".repeat(64);

/** Display form, e.g. "L-71820". */
export const ledgerLabel = (seq: number) => `L-${seq}`;

export function ledgerHash(
  hasher: Hasher,
  record: Pick<LedgerRecord, "prevHash" | "fingerprint" | "organisationDid" | "status" | "createdAt">,
): string {
  return hasher.sha256Hex(
    [record.prevHash, record.fingerprint, record.organisationDid, record.status, record.createdAt.toISOString()].join("|"),
  );
}

export type ChainCheck = { intact: true } | { intact: false; brokenAtSeq: number };

/** Recomputes every hash in order. Records must be the whole chain, sorted by seq. */
export function verifyChain(hasher: Hasher, records: readonly LedgerRecord[]): ChainCheck {
  let prev = GENESIS_HASH;
  for (const record of records) {
    if (record.prevHash !== prev || ledgerHash(hasher, record) !== record.hash) {
      return { intact: false, brokenAtSeq: record.seq };
    }
    prev = record.hash;
  }
  return { intact: true };
}
