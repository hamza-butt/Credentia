import type { Metadata } from "next";
import { Suspense } from "react";
import { OutboxView } from "@/components/features/outbox-view";
import { PageShell } from "@/components/layout/page-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { getContainer } from "@/composition/container";

export const metadata: Metadata = { title: "Demo outbox · CREDENTIA", robots: { index: false } };

export default function OutboxPage({ searchParams }: PageProps<"/demo/outbox">) {
  return (
    <PageShell>
      <header className="grid gap-2">
        <h1 className="text-2xl font-semibold text-ink sm:text-3xl">Outbox</h1>
        <p className="text-base text-slate">The demo does not send real email. Everything the app would send appears here.</p>
      </header>
      <div className="mt-8">
        <Suspense fallback={<Skeleton className="h-[480px] rounded-xl" />}>
          <Emails searchParams={searchParams} />
        </Suspense>
      </div>
    </PageShell>
  );
}

async function Emails({ searchParams }: { searchParams: PageProps<"/demo/outbox">["searchParams"] }) {
  const { id } = await searchParams;
  const emails = await getContainer().listOutbox();
  return <OutboxView emails={emails} selectedId={typeof id === "string" ? id : undefined} />;
}
