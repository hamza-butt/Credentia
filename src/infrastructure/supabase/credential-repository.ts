import "server-only";
import type { Credential } from "@/domain/entities/credential";
import type { CredentialRepository } from "@/domain/ports/repositories";
import type { Fingerprint } from "@/domain/value-objects/fingerprint";
import type { CredentialStatus, CredentialType } from "@/domain/value-objects/kinds";
import { type AdminClient, check } from "./admin-client";
import type { Database } from "./database.types";

type Row = Database["public"]["Tables"]["credentials"]["Row"];

const toCredential = (row: Row): Credential => ({
  id: row.id,
  organisationId: row.organisation_id,
  holderEmail: row.holder_email,
  holderName: row.holder_name,
  title: row.title,
  type: row.type as CredentialType,
  issuedAt: new Date(row.issued_at),
  status: row.status as CredentialStatus,
  fingerprint: row.fingerprint as Fingerprint,
  signature: row.signature,
  pdfPath: row.pdf_path,
  pdfIv: row.pdf_iv,
  pdfAuthTag: row.pdf_auth_tag,
  wrappedFileKey: row.wrapped_file_key,
  pageCount: row.page_count,
  createdAt: new Date(row.created_at),
});

export class SupabaseCredentialRepository implements CredentialRepository {
  constructor(private readonly db: AdminClient) {}

  async exists(id: string) {
    const { count, error } = await this.db.from("credentials").select("id", { count: "exact", head: true }).eq("id", id);
    check(error);
    return (count ?? 0) > 0;
  }

  async create(c: Credential) {
    const { error } = await this.db.from("credentials").insert({
      id: c.id,
      organisation_id: c.organisationId,
      holder_email: c.holderEmail,
      holder_name: c.holderName,
      title: c.title,
      type: c.type,
      issued_at: c.issuedAt.toISOString(),
      status: c.status,
      fingerprint: c.fingerprint,
      signature: c.signature,
      pdf_path: c.pdfPath,
      pdf_iv: c.pdfIv,
      pdf_auth_tag: c.pdfAuthTag,
      wrapped_file_key: c.wrappedFileKey,
      page_count: c.pageCount,
      created_at: c.createdAt.toISOString(),
    });
    check(error, {
      credentials_pkey: `${c.id} already exists.`,
      credentials_fingerprint_key: "This exact file has already been issued.",
    });
  }

  async remove(id: string) {
    const { error } = await this.db.from("credentials").delete().eq("id", id);
    check(error);
  }

  async findById(id: string) {
    const { data, error } = await this.db.from("credentials").select().eq("id", id).maybeSingle();
    check(error);
    return data ? toCredential(data) : null;
  }

  async findByIds(ids: readonly string[]) {
    if (ids.length === 0) return [];
    const { data, error } = await this.db.from("credentials").select().in("id", [...ids]);
    check(error);
    return (data ?? []).map(toCredential);
  }

  async findByFingerprint(fingerprint: string) {
    const { data, error } = await this.db.from("credentials").select().eq("fingerprint", fingerprint).maybeSingle();
    check(error);
    return data ? toCredential(data) : null;
  }

  async listByOrganisation(organisationId: string) {
    const { data, error } = await this.db
      .from("credentials")
      .select()
      .eq("organisation_id", organisationId)
      .order("created_at", { ascending: false });
    check(error);
    return (data ?? []).map(toCredential);
  }

  async listByHolder(email: string) {
    const { data, error } = await this.db
      .from("credentials")
      .select()
      .eq("holder_email", email)
      .order("issued_at", { ascending: false });
    check(error);
    return (data ?? []).map(toCredential);
  }

  async setStatus(id: string, status: CredentialStatus) {
    const { error } = await this.db.from("credentials").update({ status }).eq("id", id);
    check(error);
  }
}
