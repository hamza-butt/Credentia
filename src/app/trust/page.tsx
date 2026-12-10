import { Inbox } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requirePageUser } from "@/app/_lib/guards";
import { homePathFor } from "@/application/get-account";
import type { OrganisationSummary } from "@/application/views";
import { EmptyState } from "@/components/features/empty-state";
import { OrganisationTypeLabel } from "@/components/features/organisation-type";
import { ReviewCard } from "@/components/features/review-card";
import { StatusBadge } from "@/components/features/status-badge";
import { PageShell } from "@/components/layout/page-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { getContainer } from "@/composition/container";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Trust authority · CREDENTIA" };

export default function TrustPage() {
  return (
    <PageShell>
      <header className="grid gap-2">
        <h1 className="text-2xl font-semibold text-ink sm:text-3xl">Organisations to review</h1>
        <p className="max-w-2xl text-base text-slate">
          Approving an organisation creates its digital stamp. From then on, everything it issues can be checked.
        </p>
      </header>
      <Suspense fallback={<QueueSkeleton />}>
        <Queue />
      </Suspense>
    </PageShell>
  );
}

async function Queue() {
  const user = await requirePageUser("/trust");
  const container = getContainer();
  const account = await container.getAccount({ userId: user.id });
  if (!account.isTrustAdmin) redirect(homePathFor(account));
  const { pending, verified, rejected } = await container.listOrganisationsForReview({ actorUserId: user.id });

  return (
    <>
      <section aria-labelledby="pending" className="mt-10 grid gap-4">
        <h2 id="pending" className="flex items-baseline gap-2 text-lg font-semibold text-ink">
          Waiting for review
          <span className="font-heading text-base font-medium text-slate tabular-nums">{pending.length}</span>
        </h2>
        {pending.length === 0 ? (
          <EmptyState icon={Inbox} title="No organisations are waiting" description="New registrations appear here for review." />
        ) : (
          pending.map((organisation) => <ReviewCard key={organisation.id} organisation={organisation} />)
        )}
      </section>
      <DecidedList title="Verified organisations" organisations={verified} />
      {rejected.length > 0 && <DecidedList title="Rejected" organisations={rejected} />}
    </>
  );
}

function DecidedList({ title, organisations }: { title: string; organisations: OrganisationSummary[] }) {
  return (
    <section className="mt-12 grid gap-4">
      <h2 className="text-lg font-semibold text-ink">{title}</h2>
      <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
        {organisations.map((o) => (
          <li key={o.id} className="grid gap-2 px-5 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
            <div className="grid min-w-0 gap-1">
              <p className="font-medium text-ink">{o.name}</p>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <OrganisationTypeLabel type={o.type} />
                <span className="truncate font-mono text-xs text-slate">{o.did ?? o.domain}</span>
              </p>
              {o.rejectionReason && <p className="text-sm text-slate">Reason: {o.rejectionReason}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-3 sm:justify-end">
              {o.verifiedAt && <span className="text-xs whitespace-nowrap text-slate tabular-nums">since {formatDate(o.verifiedAt)}</span>}
              <StatusBadge status={o.status === "verified" ? "org_verified" : "org_rejected"} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function QueueSkeleton() {
  return (
    <div aria-hidden className="mt-10 grid gap-4">
      <Skeleton className="h-6 w-48" />
      <Skeleton className="h-40 rounded-xl" />
      <Skeleton className="mt-8 h-6 w-48" />
      <Skeleton className="h-32 rounded-xl" />
    </div>
  );
}
