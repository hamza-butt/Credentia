"use client";

import { useActionState } from "react";
import { type AuthFormState, googleSignInAction, signInAction } from "@/app/actions/auth";
import { FormField } from "@/components/features/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const linkErrors: Record<string, string> = {
  confirm: "That confirmation link did not work or has expired. Sign in, or create the account again.",
  demo: "The demo account could not sign in. Run npm run seed and try again.",
  google: "Google sign-in is not available right now.",
};

export function SignInForm({ next, linkError }: { next?: string; linkError?: string }) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(signInAction, {});
  const error = state.error ?? (linkError ? linkErrors[linkError] : undefined);
  return (
    <div className="grid gap-4">
      <form action={action} className="grid gap-4" noValidate>
        {next && <input type="hidden" name="next" value={next} />}
        <FormField id="email" label="Email">
          <Input id="email" name="email" type="email" autoComplete="email" defaultValue={state.email} className="h-10" required />
        </FormField>
        <FormField id="password" label="Password">
          <Input id="password" name="password" type="password" autoComplete="current-password" className="h-10" required />
        </FormField>
        {error && (
          <p role="alert" className="rounded-lg bg-not-genuine-tint px-3 py-2 text-sm text-not-genuine">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" className="h-11" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      {process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true" && (
        <form action={googleSignInAction}>
          <Button type="submit" variant="outline" size="lg" className="h-11 w-full">
            Continue with Google
          </Button>
        </form>
      )}
    </div>
  );
}
