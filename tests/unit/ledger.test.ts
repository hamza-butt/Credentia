import { describe, expect, it } from "vitest";
import { GENESIS_HASH, ledgerHash, type LedgerRecord, verifyChain } from "@/domain/entities/ledger-record";
import { NodeHasher } from "@/infrastructure/crypto/node-hasher";

const hasher = new NodeHasher();

function chain(entries: Pick<LedgerRecord, "fingerprint" | "status">[]): LedgerRecord[] {
  const records: LedgerRecord[] = [];
  let prevHash = GENESIS_HASH;
  entries.forEach((entry, i) => {
    const base = { ...entry, seq: i + 1, organisationDid: "did:web:upt.ro", createdAt: new Date(Date.UTC(2026, 6, 3, 9, i)), prevHash };
    const record = { ...base, hash: ledgerHash(hasher, base) };
    records.push(record);
    prevHash = record.hash;
  });
  return records;
}

const records = chain([
  { fingerprint: "a".repeat(64), status: "valid" },
  { fingerprint: "b".repeat(64), status: "valid" },
  { fingerprint: "a".repeat(64), status: "revoked" },
]);

describe("ledger hash chain", () => {
  it("hashes prev_hash|fingerprint|did|status|created_at", () => {
    const first = records[0];
    expect(first.prevHash).toBe(GENESIS_HASH);
    expect(first.hash).toBe(
      hasher.sha256Hex(`${GENESIS_HASH}|${"a".repeat(64)}|did:web:upt.ro|valid|2026-07-03T09:00:00.000Z`),
    );
  });

  it("verifies an intact chain", () => {
    expect(verifyChain(hasher, records)).toEqual({ intact: true });
    expect(verifyChain(hasher, [])).toEqual({ intact: true });
  });

  it("breaks when one record is edited, removed or reordered", () => {
    const edited = records.map((r) => (r.seq === 3 ? { ...r, status: "valid" as const } : r));
    expect(verifyChain(hasher, edited)).toEqual({ intact: false, brokenAtSeq: 3 });

    const rehashed = records.map((r) => (r.seq === 2 ? { ...r, fingerprint: "c".repeat(64), hash: ledgerHash(hasher, { ...r, fingerprint: "c".repeat(64) }) } : r));
    expect(verifyChain(hasher, rehashed)).toEqual({ intact: false, brokenAtSeq: 3 });

    expect(verifyChain(hasher, [records[0], records[2]])).toEqual({ intact: false, brokenAtSeq: 3 });
    expect(verifyChain(hasher, [records[1], records[0], records[2]])).toEqual({ intact: false, brokenAtSeq: 2 });
  });
});
