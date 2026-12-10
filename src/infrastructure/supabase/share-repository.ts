import "server-only";
import type { Share } from "@/domain/entities/share";
import type { ShareRepository } from "@/domain/ports/repositories";
import { type AdminClient, check } from "./admin-client";
import type { Database } from "./database.types";

type Row = Database["public"]["Tables"]["shares"]["Row"] & { share_items: { credential_id: string }[] };

const toShare = (row: Row): Share => ({
  id: row.id,
  ownerUserId: row.owner_user_id,
  recipient: row.recipient,
  tokenHash: row.token_hash,
  expiresAt: new Date(row.expires_at),
  revoked: row.revoked,
  openCount: row.open_count,
  lastOpenedAt: row.last_opened_at ? new Date(row.last_opened_at) : null,
  createdAt: new Date(row.created_at),
  credentialIds: row.share_items.map((item) => item.credential_id),
});

const WITH_ITEMS = "*, share_items(credential_id)";

export class SupabaseShareRepository implements ShareRepository {
  constructor(private readonly db: AdminClient) {}

  async exists(id: string) {
    const { count, error } = await this.db.from("shares").select("id", { count: "exact", head: true }).eq("id", id);
    check(error);
    return (count ?? 0) > 0;
  }

  async create(share: Share) {
    const { error } = await this.db.from("shares").insert({
      id: share.id,
      owner_user_id: share.ownerUserId,
      recipient: share.recipient,
      token_hash: share.tokenHash,
      expires_at: share.expiresAt.toISOString(),
      revoked: share.revoked,
      open_count: share.openCount,
      last_opened_at: share.lastOpenedAt?.toISOString() ?? null,
      created_at: share.createdAt.toISOString(),
    });
    check(error, { shares_pkey: "Share ID collision. Try again." });
    const items = share.credentialIds.map((credential_id) => ({ share_id: share.id, credential_id }));
    const { error: itemsError } = await this.db.from("share_items").insert(items);
    if (itemsError) {
      // No transactions over the REST API: remove the share so no empty share is left behind.
      await this.db.from("shares").delete().eq("id", share.id);
      check(itemsError);
    }
  }

  async findById(id: string) {
    const { data, error } = await this.db.from("shares").select(WITH_ITEMS).eq("id", id).maybeSingle();
    check(error);
    return data ? toShare(data) : null;
  }

  async findByTokenHash(tokenHash: string) {
    const { data, error } = await this.db.from("shares").select(WITH_ITEMS).eq("token_hash", tokenHash).maybeSingle();
    check(error);
    return data ? toShare(data) : null;
  }

  // shortcut: read-then-write, so two opens at the same instant can count once; use an RPC increment if counts must be exact.
  async recordOpen(id: string, at: Date) {
    const { data, error } = await this.db.from("shares").select("open_count").eq("id", id).single();
    check(error);
    const { error: updateError } = await this.db
      .from("shares")
      .update({ open_count: data!.open_count + 1, last_opened_at: at.toISOString() })
      .eq("id", id);
    check(updateError);
  }

  async listByOwner(userId: string) {
    const { data, error } = await this.db
      .from("shares")
      .select(WITH_ITEMS)
      .eq("owner_user_id", userId)
      .order("created_at", { ascending: false });
    check(error);
    return (data ?? []).map(toShare);
  }

  async cancel(id: string) {
    const { error } = await this.db.from("shares").update({ revoked: true }).eq("id", id);
    check(error);
  }
}
