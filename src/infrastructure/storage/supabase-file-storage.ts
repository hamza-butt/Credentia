import "server-only";
import type { FileStorage } from "@/domain/ports/file-storage";
import type { AdminClient } from "../supabase/admin-client";

export const CREDENTIALS_BUCKET = "credentials";

/** Private bucket; holds ciphertext only. */
export class SupabaseFileStorage implements FileStorage {
  constructor(private readonly db: AdminClient) {}

  async put(path: string, bytes: Uint8Array) {
    const { error } = await this.db.storage
      .from(CREDENTIALS_BUCKET)
      .upload(path, bytes, { contentType: "application/octet-stream", upsert: false });
    if (error) throw new Error(`Could not store ${path}: ${error.message}`);
  }

  async get(path: string) {
    const { data, error } = await this.db.storage.from(CREDENTIALS_BUCKET).download(path);
    if (error || !data) throw new Error(`Could not read ${path}: ${error?.message ?? "no data"}`);
    return new Uint8Array(await data.arrayBuffer());
  }

  async remove(path: string) {
    const { error } = await this.db.storage.from(CREDENTIALS_BUCKET).remove([path]);
    if (error) throw new Error(`Could not remove ${path}: ${error.message}`);
  }
}
