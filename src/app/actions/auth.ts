"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { homePathFor } from "@/application/get-account";
import {
  type AuthFailure,
  googleSignInUrl,
  signInWithPassword,
  signOut,
  signUpWithPassword,
} from "@/composition/auth";
import { getContainer } from "@/composition/container";
import { DEMO_ACCOUNTS, type DemoAccount } from "@/composition/demo-accounts";

export type AuthFormState = { error?: string; email?: string; done?: boolean };

const messages: Record<AuthFailure, string> = {
  invalid_credentials: "The email or password is not right.",
  email_not_confirmed: "Confirm your email first: open the link we sent you.",
  user_exists: "An account with this email already exists. Sign in instead.",
  weak_password: "Choose a longer password: at least 8 characters.",
  unknown: "Signing in did not work. Try again.",
};

const appUrl = () => (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** Only same-site paths, so ?next= cannot send people to another website. */
const safeNext = (next: unknown) =>
  typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : null;

async function landingPath(userId: string, next: string | null) {
  return next ?? homePathFor(await getContainer().getAccount({ userId }));
}

const SignIn = z.object({
  email: z.string().trim().min(1, "Enter your email.").max(254),
  password: z.string().min(1, "Enter your password.").max(200),
});

export async function signInAction(_state: AuthFormState, form: FormData): Promise<AuthFormState> {
  const parsed = SignIn.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message, email: String(form.get("email") ?? "") };
  const result = await signInWithPassword(parsed.data.email, parsed.data.password);
  if (!result.ok) return { error: messages[result.failure], email: parsed.data.email };
  redirect(await landingPath(result.userId, safeNext(form.get("next"))));
}

export async function demoSignInAction(account: DemoAccount) {
  const { email, password } = DEMO_ACCOUNTS[account];
  const result = await signInWithPassword(email, password);
  if (!result.ok) redirect("/login?error=demo");
  redirect(await landingPath(result.userId, null));
}

const SignUp = z.object({
  name: z.string().trim().min(2, "Enter your full name.").max(120),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
  password: z.string().min(8, "Choose a password with at least 8 characters.").max(200),
});

export async function signUpAction(_state: AuthFormState, form: FormData): Promise<AuthFormState> {
  const parsed = SignUp.safeParse({ name: form.get("name"), email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message, email: String(form.get("email") ?? "") };
  const result = await signUpWithPassword({ ...parsed.data, confirmUrl: `${appUrl()}/auth/callback` });
  if (!result.ok) return { error: messages[result.failure], email: parsed.data.email };
  return { done: true, email: parsed.data.email };
}

export async function googleSignInAction() {
  const url = await googleSignInUrl(`${appUrl()}/auth/callback`);
  redirect(url ?? "/login?error=google");
}

export async function signOutAction() {
  await signOut();
  redirect("/login");
}
