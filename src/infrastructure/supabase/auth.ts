import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import type { Database } from "./database.types";

export type SessionUser = { id: string; email: string; name: string };

/** Per-request client that reads and writes the auth cookies (anon key: it acts as the signed-in user). */
async function createSessionClient() {
  const store = await cookies();
  await io(); // the auth client reads the clock (token expiry): keep it out of the prerendered shell.
  return createServerClient<Database>(env("NEXT_PUBLIC_SUPABASE_URL"), env("NEXT_PUBLIC_SUPABASE_ANON_KEY"), {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Server Components cannot set cookies; the proxy refreshes the session on the next request.
        }
      },
    },
  });
}

/**
 * The signed-in user, or null. Email confirmation is on, so a session always belongs to a confirmed email:
 * that email is what proves ownership of documents.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub || typeof claims.email !== "string" || !claims.email) return null;
  const name = (claims.user_metadata as { full_name?: string } | undefined)?.full_name;
  return { id: claims.sub, email: claims.email.trim().toLowerCase(), name: name?.trim() || claims.email };
}

export type AuthFailure = "invalid_credentials" | "email_not_confirmed" | "user_exists" | "weak_password" | "unknown";

const failure = (code: string | undefined): AuthFailure =>
  code === "invalid_credentials" || code === "email_not_confirmed" || code === "weak_password"
    ? code
    : code === "user_already_exists" || code === "email_exists"
      ? "user_exists"
      : "unknown";

export async function signInWithPassword(email: string, password: string) {
  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  return error ? { ok: false as const, failure: failure(error.code) } : { ok: true as const, userId: data.user.id };
}

/** Sends the confirmation email; the account works once the link in it is opened. */
export async function signUpWithPassword(input: { email: string; password: string; name: string; confirmUrl: string }) {
  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: { data: { full_name: input.name }, emailRedirectTo: input.confirmUrl },
  });
  if (error) return { ok: false as const, failure: failure(error.code) };
  // An existing, confirmed email comes back without identities (Supabase hides that the account exists).
  if (data.user && data.user.identities?.length === 0) return { ok: false as const, failure: "user_exists" as const };
  return { ok: true as const };
}

/** Finishes email confirmation or Google sign-in (PKCE code in the callback URL). */
export async function exchangeCodeForSession(code: string) {
  const supabase = await createSessionClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  return !error;
}

export async function googleSignInUrl(redirectTo: string) {
  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
  return error ? null : data.url;
}

export async function signOut() {
  const supabase = await createSessionClient();
  await supabase.auth.signOut();
}

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be set in .env.local (see .env.example).`);
  return value;
}
