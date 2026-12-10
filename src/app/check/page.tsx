import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckFile } from "@/components/features/check-file";
import { CheckResult } from "@/components/features/check-result";
import { PageShell } from "@/components/layout/page-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { getContainer } from "@/composition/container";

export const metadata: Metadata = { title: "Check a document · CREDENTIA" };

export default function CheckPage({ searchParams }: PageProps<"/check">) {
  return (
    <PageShell account={false}>
      <div className="mx-auto grid w-full max-w-3xl gap-8">
        <header className="grid gap-2">
          <h1 className="text-2xl font-semibold text-ink sm:text-3xl">Check a document</h1>
          <p className="text-slate">See whether a file was issued through CREDENTIA, by whom, and whether it is still valid.</p>
        </header>
        <Suspense fallback={<Skeleton className="h-64 rounded-2xl" />}>
          <ById id={searchParams.then((p) => (typeof p.id === "string" ? p.id : null))} />
        </Suspense>
        <CheckFile />
      </div>
    </PageShell>
  );
}

/** Opened from the QR code in a document's verification tag: /check?id=CRED-… */
async function ById({ id: idPromise }: { id: Promise<string | null> }) {
  const id = (await idPromise)?.trim();
  if (!id) return null;
  const outcome = await getContainer().checkId({ credentialId: id.slice(0, 64) });
  return (
    <section aria-label={`Result for ${id}`} className="grid gap-3">
      <p className="text-sm text-slate">
        Result for certificate <span className="font-mono text-ink">{id.toUpperCase()}</span>
      </p>
      <CheckResult outcome={outcome} source="id" />
    </section>
  );
}
