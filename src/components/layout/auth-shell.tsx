import type { ReactNode } from "react";
import { Logo } from "@/components/layout/logo";

/** Centred, minimal card for sign-in and sign-up. */
export function AuthShell({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <main className="flex flex-1 flex-col items-center px-4 py-10 sm:py-16">
      <Logo />
      <div className="mt-8 w-full max-w-[460px] rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <div className="grid gap-1">
          <h1 className="text-xl font-semibold text-ink">{title}</h1>
          <p className="text-sm text-slate">{description}</p>
        </div>
        <div className="mt-6">{children}</div>
      </div>
    </main>
  );
}
