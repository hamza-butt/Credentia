import { Building2, FileText, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requirePageUser } from "@/app/_lib/guards";
import { CertificateCardSkeleton } from "@/components/features/certificate-card";
import { EmptyState } from "@/components/features/empty-state";
import { MeNav } from "@/components/features/me-nav";
import { MyDocuments } from "@/components/features/my-documents";
import { PageShell } from "@/components/layout/page-shell";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getContainer } from "@/composition/container";

export const metadata: Metadata = { title: "My documents · CREDENTIA" };

export default function MyDocumentsPage() {
  return (
    <PageShell>
      <Suspense fallback={<DocumentsSkeleton />}>
        <Documents />
      </Suspense>
    </PageShell>
  );
}

async function Documents() {
  const user = await requirePageUser("/me");
  const documents = await getContainer().listMyDocuments({ actorEmail: user.email });

  return (
    <div className="grid gap-8">
      <header className="grid gap-2">
        <h1 className="text-2xl font-semibold text-ink sm:text-3xl">Welcome back, {user.name.split(" ")[0]}</h1>
        <p className="max-w-2xl text-slate">
          Documents issued to <span className="font-medium text-ink">{user.email}</span>, from every organisation.
        </p>
      </header>
      <MeNav current="/me" />

      {documents.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No documents yet"
          description={`When an organisation issues a document to ${user.email}, it appears here, ready to share.`}
          action={
            <Link href="/org/register" className={buttonVariants({ variant: "outline", size: "lg" })}>
              <Building2 /> Register an organisation instead
            </Link>
          }
        />
      ) : (
        <>
          <p className="flex items-start gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-slate">
            <ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-brand" />
            <span>
              <span className="font-medium text-ink">A shared URL is the official proof.</span> A downloaded file is a copy: anyone can
              check it with its QR code or on{" "}
              <Link href="/check" className="font-medium text-brand underline-offset-4 hover:underline">
                Check a file
              </Link>
              .
            </span>
          </p>
          <MyDocuments
            documents={documents.map((d) => ({
              id: d.id,
              title: d.title,
              holderName: d.holderName,
              issuedAt: d.issuedAt,
              status: d.status,
              organisation: d.organisation.name,
            }))}
          />
        </>
      )}
    </div>
  );
}

function DocumentsSkeleton() {
  return (
    <div aria-hidden className="grid gap-8">
      <div className="grid gap-3">
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-5 w-96 max-w-full" />
      </div>
      <Skeleton className="h-11 w-56" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <CertificateCardSkeleton />
        <CertificateCardSkeleton />
        <CertificateCardSkeleton />
      </div>
    </div>
  );
}
