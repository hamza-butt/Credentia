import { EyeOff, LinkIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import type { ShareView } from "@/application/view-share";
import { CertificateCardSkeleton } from "@/components/features/certificate-card";
import { EmptyState } from "@/components/features/empty-state";
import { ResultBanner } from "@/components/features/result-banner";
import { SharedDocumentView } from "@/components/features/shared-document";
import { statuses, toneClasses } from "@/components/features/status-badge";
import { PageShell } from "@/components/layout/page-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getContainer } from "@/composition/container";
import { formatDateTimeFull } from "@/lib/format";
import { cn } from "@/lib/utils";

// The token is a secret: keep it out of search engines and out of the Referer header.
export const metadata: Metadata = { title: "Shared documents · CREDENTIA", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function SharedDocumentsPage({ params }: PageProps<"/s/[token]">) {
  return (
    <PageShell account={false}>
      <Suspense fallback={<ShareSkeleton />}>
        <Shared token={params.then((p) => p.token)} />
      </Suspense>
    </PageShell>
  );
}

async function Shared({ token: tokenPromise }: { token: Promise<string> }) {
  const token = await tokenPromise;
  const view = await getContainer().viewShare({ token, countOpen: true });
  if (view.state === "unknown") {
    return (
      <EmptyState
        tone="error"
        icon={LinkIcon}
        title="This URL does not work"
        description="It may be incomplete. Check that you copied the whole URL, or ask the person who shared it for a new one."
        className="mx-auto max-w-2xl"
      />
    );
  }
  if (view.state !== "active") return <Closed view={view} />;

  const { documents } = view;
  return (
    <div className="grid gap-8">
      <header className="grid gap-3">
        <h1 className="text-2xl font-semibold text-ink sm:text-3xl">
          Shared with {view.recipient} by {view.sharedBy}
        </h1>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-slate">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1 text-xs font-medium text-white">
            <EyeOff aria-hidden className="size-4" /> View only
          </span>
          <span>
            {documents.length} {documents.length === 1 ? "document" : "documents"} · works until{" "}
            <span className="text-ink tabular-nums">{formatDateTimeFull(view.expiresAt)}</span>
          </span>
        </p>
      </header>

      {documents.length === 1 ? (
        <SharedDocumentView document={documents[0]} token={token} watermark={view.watermark} />
      ) : (
        <Tabs defaultValue={documents[0].credentialId} className="gap-8">
          <TabsList aria-label="Shared documents" className={cn("grid w-full gap-2 bg-transparent p-0 group-data-horizontal/tabs:h-auto", documents.length === 2 ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-3")}>
            {documents.map((d) => {
              const { icon: Icon, label, tone } = statuses[d.verification.result];
              return (
                <TabsTrigger
                  key={d.credentialId}
                  value={d.credentialId}
                  className="h-auto min-w-0 items-start justify-start gap-2.5 rounded-xl border border-line bg-surface px-4 py-3 text-left whitespace-normal text-slate data-active:border-brand data-active:text-ink data-active:ring-1 data-active:ring-brand"
                >
                  <Icon aria-label={label} className={cn("mt-0.5 size-5", toneClasses[tone].text)} />
                  <span className="grid min-w-0">
                    <span className="line-clamp-2 text-sm font-medium">{d.title}</span>
                    <span className="truncate text-xs font-normal text-slate">{d.verification.organisation?.name}</span>
                  </span>
                </TabsTrigger>
              );
            })}
          </TabsList>
          {documents.map((d) => (
            <TabsContent key={d.credentialId} value={d.credentialId}>
              <SharedDocumentView document={d} token={token} watermark={view.watermark} />
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  );
}

function Closed({ view }: { view: Extract<ShareView, { state: "expired" | "cancelled" }> }) {
  const sentence =
    view.state === "expired"
      ? `${view.sharedBy} shared documents with ${view.recipient} until ${formatDateTimeFull(view.expiresAt)}. Ask ${view.sharedBy} for a new URL.`
      : `${view.sharedBy} stopped sharing these documents with ${view.recipient}. Ask ${view.sharedBy} for a new URL if you still need them.`;
  return <ResultBanner result={view.state} sentence={sentence} className="mx-auto w-full max-w-3xl" />;
}

function ShareSkeleton() {
  return (
    <div aria-hidden className="grid gap-8">
      <div className="grid gap-3">
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-6 w-64" />
      </div>
      <Skeleton className="h-72 rounded-2xl" />
      <CertificateCardSkeleton withFooter={false} />
    </div>
  );
}
