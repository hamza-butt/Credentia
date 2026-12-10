import { FileText, Link2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requirePageUser } from "@/app/_lib/guards";
import { EmptyState } from "@/components/features/empty-state";
import { MeNav } from "@/components/features/me-nav";
import { SharesList } from "@/components/features/shares-list";
import { PageShell } from "@/components/layout/page-shell";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getContainer } from "@/composition/container";
import { formatTimeLeft } from "@/lib/format";

export const metadata: Metadata = { title: "Shared URLs · CREDENTIA" };

export default function SharesPage() {
  return (
    <PageShell>
      <div className="grid gap-8">
        <header className="grid gap-2">
          <h1 className="text-2xl font-semibold text-ink sm:text-3xl">Shared URLs</h1>
          <p className="max-w-2xl text-slate">
            Who you shared documents with, how often they opened them, and when each URL stops working. For your security, a URL is shown
            only once, when you create it.
          </p>
        </header>
        <MeNav current="/me/shares" />
        <Suspense fallback={<SharesSkeleton />}>
          <Shares />
        </Suspense>
      </div>
    </PageShell>
  );
}

async function Shares() {
  const user = await requirePageUser("/me/shares");
  const shares = await getContainer().listMyShares({ actorUserId: user.id });
  if (shares.length === 0) {
    return (
      <EmptyState
        icon={Link2}
        title="No shared URLs yet"
        description="Select one or more documents and generate a URL for a company. It appears here with its expiry and how often it was opened."
        action={
          <Link href="/me" className={buttonVariants({ size: "lg" })}>
            <FileText /> Go to my documents
          </Link>
        }
      />
    );
  }
  const now = new Date();
  return <SharesList shares={shares.map((s) => ({ ...s, timeLeft: formatTimeLeft(s.expiresAt, now) }))} />;
}

function SharesSkeleton() {
  return (
    <div aria-hidden className="divide-y divide-line rounded-xl border border-line bg-surface">
      {[0, 1].map((i) => (
        <div key={i} className="grid gap-3 px-5 py-5 md:grid-cols-[minmax(0,1fr)_15rem_13rem] md:items-center">
          <div className="grid gap-2">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-7 w-72 max-w-full" />
          </div>
          <div className="grid gap-2">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-4 w-28" />
          </div>
          <Skeleton className="h-7 w-24 rounded-full" />
        </div>
      ))}
    </div>
  );
}
