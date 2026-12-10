import "server-only";
import type { Organisation } from "@/domain/entities/organisation";
import type {
  AccountDirectory,
  NewOrganisation,
  OrganisationRepository,
  TrustAuthorityRepository,
} from "@/domain/ports/repositories";
import type { OrganisationStatus, OrganisationType } from "@/domain/value-objects/kinds";
import { type AdminClient, check } from "./admin-client";
import type { Database } from "./database.types";

type Row = Database["public"]["Tables"]["organisations"]["Row"];

const toOrganisation = (row: Row): Organisation => ({
  id: row.id,
  type: row.type as OrganisationType,
  name: row.name,
  domain: row.domain,
  contactEmail: row.contact_email,
  ownerUserId: row.owner_user_id,
  status: row.status as OrganisationStatus,
  rejectionReason: row.rejection_reason,
  did: row.did,
  publicJwk: row.public_jwk as JsonWebKey | null,
  privateJwkWrapped: row.private_jwk_encrypted,
  verifiedAt: row.verified_at ? new Date(row.verified_at) : null,
  createdAt: new Date(row.created_at),
});

export class SupabaseOrganisationRepository implements OrganisationRepository {
  constructor(private readonly db: AdminClient) {}

  async create(input: NewOrganisation): Promise<Organisation> {
    const { data, error } = await this.db
      .from("organisations")
      .insert({
        type: input.type,
        name: input.name,
        domain: input.domain,
        contact_email: input.contactEmail,
        owner_user_id: input.ownerUserId,
      })
      .select()
      .single();
    check(error, {
      organisations_owner_user_id_key: "This account has already registered an organisation.",
      organisations_contact_email_key: "An organisation with this contact email is already registered.",
    });
    return toOrganisation(data!);
  }

  async findById(id: string) {
    const { data, error } = await this.db.from("organisations").select().eq("id", id).maybeSingle();
    check(error);
    return data ? toOrganisation(data) : null;
  }

  async findByOwner(userId: string) {
    const { data, error } = await this.db.from("organisations").select().eq("owner_user_id", userId).maybeSingle();
    check(error);
    return data ? toOrganisation(data) : null;
  }

  async listAll() {
    const { data, error } = await this.db.from("organisations").select().order("created_at", { ascending: false });
    check(error);
    return (data ?? []).map(toOrganisation);
  }

  async save(organisation: Organisation) {
    const { error } = await this.db
      .from("organisations")
      .update({
        status: organisation.status,
        rejection_reason: organisation.rejectionReason,
        did: organisation.did,
        public_jwk: organisation.publicJwk as Database["public"]["Tables"]["organisations"]["Row"]["public_jwk"],
        private_jwk_encrypted: organisation.privateJwkWrapped,
        verified_at: organisation.verifiedAt?.toISOString() ?? null,
      })
      .eq("id", organisation.id);
    check(error, { organisations_did_key: "Another verified organisation already uses this website domain." });
  }
}

export class SupabaseTrustAuthorityRepository implements TrustAuthorityRepository {
  constructor(private readonly db: AdminClient) {}

  async isTrustAdmin(userId: string) {
    const { data, error } = await this.db.from("trust_admins").select("user_id").eq("user_id", userId).maybeSingle();
    check(error);
    return data !== null;
  }
}

export class SupabaseAccountDirectory implements AccountDirectory {
  constructor(private readonly db: AdminClient) {}

  async hasConfirmedAccount(email: string) {
    const { data, error } = await this.db.rpc("account_exists", { p_email: email });
    check(error);
    return data === true;
  }
}
