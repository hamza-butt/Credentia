"use client";

import { MailCheck } from "lucide-react";
import { useActionState } from "react";
import { type AuthFormState, signUpAction } from "@/app/actions/auth";
import { FormField } from "@/components/features/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function SignUpForm({ email }: { email?: string }) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(signUpAction, { email });

  if (state.done) {
    return (
      <div role="status" className="grid justify-items-center gap-3 py-4 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-brand-tint text-brand">
          <MailCheck aria-hidden className="size-5" />
        </span>
        <h2 className="text-lg font-semibold text-ink">Confirm your email</h2>
        <p className="max-w-sm text-sm text-slate">
          We sent a link to <span className="font-medium text-ink">{state.email}</span>. Open it to finish creating
          your account. Documents issued to this address appear as soon as you sign in.
        </p>
        <p className="text-xs text-slate">
          Local demo: the email is in Mailpit at{" "}
          <a className="text-brand underline underline-offset-3" href="http://127.0.0.1:54324" target="_blank" rel="noreferrer">
            127.0.0.1:54324
          </a>
          .
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="grid gap-4" noValidate>
      <FormField id="name" label="Full name">
        <Input id="name" name="name" autoComplete="name" className="h-10" required />
      </FormField>
      <FormField id="email" label="Email" hint="Use the address your documents were issued to.">
        <Input id="email" name="email" type="email" autoComplete="email" defaultValue={state.email} className="h-10" required />
      </FormField>
      <FormField id="password" label="Password" hint="At least 8 characters.">
        <Input id="password" name="password" type="password" autoComplete="new-password" className="h-10" required />
      </FormField>
      {state.error && (
        <p role="alert" className="rounded-lg bg-not-genuine-tint px-3 py-2 text-sm text-not-genuine">
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" className="h-11" disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
      </Button>
    </form>
  );
}
