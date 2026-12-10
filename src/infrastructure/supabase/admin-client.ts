import "server-only";
import { createClient, type PostgrestError } from "@supabase/supabase-js";
import { InvalidState } from "@/domain/errors/domain-error";
import type { Database } from "./database.types";

/** Service-role client: bypasses RLS. Server only; every use case does its own authorisation. */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local (see .env.example).");
  }
  return createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export type AdminClient = ReturnType<typeof createAdminClient>;

export const UNIQUE_VIOLATION = "23505";

/** Throws a database error, turning known unique violations into a readable InvalidState. */
export function check(error: PostgrestError | null, uniqueMessages: Record<string, string> = {}): void {
  if (!error) return;
  if (error.code === UNIQUE_VIOLATION) {
    const match = Object.entries(uniqueMessages).find(([constraint]) => error.message.includes(constraint));
    if (match) throw new InvalidState(match[1]);
  }
  throw new Error(`Database error ${error.code}: ${error.message}`);
}
