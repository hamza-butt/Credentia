"use client";

import { Building2, GraduationCap, Loader2, School, ShieldCheck, UserRound } from "lucide-react";
import { useTransition } from "react";
import { demoSignInAction } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

const accounts = [
  { key: "trust", role: "Trust authority", who: "Approves organisations", icon: ShieldCheck },
  { key: "fulda", role: "University", who: "Hochschule Fulda", icon: GraduationCap },
  { key: "upt", role: "University", who: "Politehnica University of Timișoara", icon: GraduationCap },
  { key: "bank", role: "Company issuer", who: "Deutsche Bank AG", icon: Building2 },
  { key: "academy", role: "Training provider", who: "Timișoara Coding Academy, pending", icon: School },
  { key: "hamza", role: "Student", who: "Hamza Butt", icon: UserRound },
] as const;

/** One click signs in as a seeded demo account. */
export function DemoSignIn() {
  const [pending, start] = useTransition();
  return (
    <ul className="grid gap-2" aria-label="Demo accounts">
      {accounts.map(({ key, role, who, icon: Icon }) => (
        <li key={key}>
          <button
            type="button"
            disabled={pending}
            onClick={() => start(() => demoSignInAction(key))}
            className={cn(
              "flex min-h-14 w-full items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2 text-left transition-colors duration-150",
              "hover:border-brand hover:bg-brand-tint focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60",
            )}
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-tint text-brand">
              <Icon aria-hidden className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-ink">{role}</span>
              <span className="block truncate text-xs text-slate">{who}</span>
            </span>
            {pending && <Loader2 aria-hidden className="size-4 animate-spin text-slate" />}
          </button>
        </li>
      ))}
    </ul>
  );
}
