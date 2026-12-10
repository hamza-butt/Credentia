import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requirePageUser } from "@/app/_lib/guards";
import { CertificateCardSkeleton } from "@/components/features/certificate-card";
import { CredentialsTable } from "@/components/features/credentials-table";
import { IssuePanel } from "@/components/features/issue-panel";
import { StatusBadge } from "@/components/features/status-badge";
import { SummaryTiles } from "@/components/features/summary-tiles";
import { VerificationStatusPanel } from "@/components/features/verification-status-panel";
import { PageShell } from "@/components/layout/page-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { getContainer } from "@/composition/container";

export const metadata: Metadata = { title: "Organisation · CREDENTIA" };

export default function OrganisationPage() {
  return (
    <PageShell>
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard />
      </Suspense>
    </PageShell>
  );
}

async function Dashboard() {
  const user = await requirePageUser("/org");
  const container = getContainer();
  const { organisation } = await container.getAccount({ userId: user.id });
  if (!organisation) redirect("/org/register");
  if (organisation.status !== "verified") return <VerificationStatusPanel organisation={organisation} />;

  const { credentials, counts } = await container.listOrganisationCredentials({ actorUserId: user.id });
  return (
    <div className="grid gap-10">
      <header className="grid gap-3">
        <StatusBadge status="org_verified" className="justify-self-start" />
        <h1 className="text-2xl font-semibold text-ink sm:text-3xl">{organisation.name}</h1>
        <p className="font-mono text-xs break-all text-slate">{organisation.did}</p>
      </header>
      <SummaryTiles
        tiles={[
          { label: "Issued", value: counts.issued },
          { label: "Valid", value: counts.valid, tone: "valid" },
          { label: "Revoked", value: counts.revoked, tone: "revoked" },
        ]}
      />
      <IssuePanel organisationName={organisation.name} />
      <CredentialsTable credentials={credentials} />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div aria-hidden className="grid gap-10">
      <div className="grid gap-3">
        <Skeleton className="h-7 w-48 rounded-full" />
        <Skeleton className="h-9 w-2/3" />
      </div>
      <div className="grid grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-6 rounded-2xl border border-line bg-surface p-8 lg:grid-cols-2">
        <Skeleton className="h-72 rounded-xl" />
        <CertificateCardSkeleton withFooter={false} />
      </div>
    </div>
  );
}
