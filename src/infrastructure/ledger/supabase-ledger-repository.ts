import "server-only";
import { GENESIS_HASH, ledgerHash, type LedgerRecord } from "@/domain/entities/ledger-record";
import type { Hasher } from "@/domain/ports/hasher";
import type { LedgerRepository, NewLedgerRecord } from "@/domain/ports/repositories";
import type { CredentialStatus } from "@/domain/value-objects/kinds";
import { type AdminClient, check, UNIQUE_VIOLATION } from "../supabase/admin-client";
import type { Database } from "../supabase/database.types";

type Row = Database["public"]["Tables"]["ledger"]["Row"];

export const toLedgerRecord = (row: Row): LedgerRecord => ({
  seq: row.seq,
  fingerprint: row.fingerprint,
  organisationDid: row.organisation_did,
  status: row.status as CredentialStatus,
  createdAt: new Date(row.created_at),
  prevHash: row.prev_hash,
  hash: row.hash,
});

/**
 * Hash-chained, append-only ledger. The hash is computed here from the domain rule; the unique prev_hash
 * constraint makes a concurrent append fail instead of forking the chain, and then we retry on the new head.
 */
export class SupabaseLedgerRepository implements LedgerRepository {
  constructor(
    private readonly db: AdminClient,
    private readonly hasher: Hasher,
  ) {}

  async append(input: NewLedgerRecord): Promise<LedgerRecord> {
    // Postgres keeps microseconds, JS dates milliseconds: store exactly what was hashed.
    const createdAt = new Date(input.createdAt.getTime());
    for (let attempt = 0; attempt < 5; attempt++) {
      const { data: head, error: headError } = await this.db
        .from("ledger")
        .select("hash")
        .order("seq", { ascending: false })
        .limit(1)
        .maybeSingle();
      check(headError);
      const prevHash = head?.hash ?? GENESIS_HASH;
      const hash = ledgerHash(this.hasher, { ...input, createdAt, prevHash });
      const { data, error } = await this.db
        .from("ledger")
        .insert({
          fingerprint: input.fingerprint,
          organisation_did: input.organisationDid,
          status: input.status,
          created_at: createdAt.toISOString(),
          prev_hash: prevHash,
          hash,
        })
        .select()
        .single();
      if (error?.code === UNIQUE_VIOLATION && error.message.includes("ledger_prev_hash_key")) continue;
      check(error);
      return toLedgerRecord(data!);
    }
    throw new Error("The ledger is busy. Try again.");
  }

  async listAll(): Promise<LedgerRecord[]> {
    const { data, error } = await this.db.from("ledger").select().order("seq", { ascending: true });
    check(error);
    return (data ?? []).map(toLedgerRecord);
  }
}
