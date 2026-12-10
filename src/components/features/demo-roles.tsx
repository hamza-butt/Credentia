"use client";

import { Briefcase, Building2, GraduationCap, Loader2, ShieldCheck, UserRound } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { demoSignInAction } from "@/app/actions/auth";
import { Button, buttonVariants } from "@/components/ui/button";
import type { DemoAccount } from "@/composition/demo-accounts";

const roles = [
  { key: "trust", role: "Trust authority", who: "CREDENTIA Trust Authority", does: "Checks organisations and gives each one its digital stamp.", action: "Sign in as trust authority", icon: ShieldCheck },
  { key: "upt", role: "University", who: "Politehnica University of Timișoara", does: "Issues degrees and certificates to a person's email.", action: "Sign in as UPT", icon: GraduationCap },
  { key: "nova", role: "Company issuer", who: "Nova Software SRL", does: "Issues an experience letter to a former employee.", action: "Sign in as Nova Software", icon: Building2 },
  { key: "anna", role: "User", who: "Anna Schmidt", does: "Keeps every document in one place and shares them with one URL.", action: "Sign in as Anna", icon: UserRound },
] as const satisfies readonly { key: DemoAccount; [field: string]: unknown }[];

const card = "flex flex-col gap-4 rounded-xl border border-line bg-surface p-5";

/** The five demo roles: four sign in with one click, the viewing company opens the demo URL without an account. */
export function DemoRoles({ companyHref }: { companyHref: string | null }) {
  const [pending, start] = useTransition();
  const [chosen, setChosen] = useState<DemoAccount | null>(null);

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {roles.map(({ key, role, who, does, action, icon }) => (
        <li key={key} className={card}>
          <RoleHeading icon={icon} role={role} who={who} />
          <p className="text-sm text-slate">{does}</p>
          <Button
            size="lg"
            variant="outline"
            className="mt-auto h-11 w-full"
            disabled={pending}
            aria-label={action}
            onClick={() => {
              setChosen(key);
              start(() => demoSignInAction(key));
            }}
          >
            {pending && chosen === key && <Loader2 className="animate-spin" />}
            Sign in
          </Button>
        </li>
      ))}
      <li className={`${card} border-brand bg-brand-tint/40`}>
        <RoleHeading icon={Briefcase} role="Viewing company" who="XYZ GmbH" />
        <p className="text-sm text-slate">Opens Anna&apos;s URL without an account and sees the proof.</p>
        {companyHref ? (
          <Link href={companyHref} className={buttonVariants({ size: "lg", className: "mt-auto h-11 w-full" })}>
            Open the URL
          </Link>
        ) : (
          <p className="mt-auto text-sm text-slate">
            No demo URL yet. Run <code className="font-mono text-ink">npm run seed</code>.
          </p>
        )}
      </li>
    </ul>
  );
}

function RoleHeading({ icon: Icon, role, who }: { icon: typeof ShieldCheck; role: string; who: string }) {
  return (
    <div className="grid gap-3">
      <span className="grid size-10 place-items-center rounded-full bg-brand-tint text-brand">
        <Icon aria-hidden className="size-5" />
      </span>
      <div>
        <h3 className="font-heading text-lg font-semibold text-ink">{role}</h3>
        <p className="text-sm text-ink">{who}</p>
      </div>
    </div>
  );
}
