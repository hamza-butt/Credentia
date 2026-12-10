import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requirePageUser } from "@/app/_lib/guards";
import { OrganisationRegisterForm } from "@/components/features/organisation-register-form";
import { PageShell } from "@/components/layout/page-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { getContainer } from "@/composition/container";

export const metadata: Metadata = { title: "Register your organisation · CREDENTIA" };

export default function OrganisationRegisterPage() {
  return (
    <PageShell>
      <div className="mx-auto grid max-w-2xl gap-8">
        <header className="grid gap-2">
          <h1 className="text-2xl font-semibold text-ink">Register your organisation</h1>
          <p className="text-base text-slate">
            Once the trust authority has verified it, your organisation gets its own digital stamp and can issue
            documents.
          </p>
        </header>
        <div className="rounded-xl border border-line bg-surface p-6 sm:p-8">
          <Suspense fallback={<Skeleton className="h-80" />}>
            <RegisterOrRedirect />
          </Suspense>
        </div>
      </div>
    </PageShell>
  );
}

async function RegisterOrRedirect() {
  const user = await requirePageUser("/org/register");
  const { organisation } = await getContainer().getAccount({ userId: user.id });
  if (organisation) redirect("/org");
  return <OrganisationRegisterForm />;
}
