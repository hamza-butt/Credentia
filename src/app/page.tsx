import { FileSearch, ScanLine } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { CertificateCard } from "@/components/features/certificate-card";
import { DemoRoles } from "@/components/features/demo-roles";
import { StatusBadge } from "@/components/features/status-badge";
import { PageShell } from "@/components/layout/page-shell";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getContainer } from "@/composition/container";

const steps = [
  { title: "Organisation issues", text: "A verified university or company uploads a PDF for a person's email." },
  { title: "Stamp and encrypt", text: "CREDENTIA adds a QR tag, signs the fingerprint and stores the file encrypted." },
  { title: "User shares a URL", text: "The person picks documents and sends one URL that expires on its own." },
  { title: "Company views and verifies", text: "Four checks and a view-only copy, marked with who is looking." },
];

export default function Home() {
  return (
    <PageShell className="grid gap-20 sm:gap-24">
      <section className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-16">
        <div className="grid gap-6">
          <h1 className="text-3xl leading-[1.05] font-semibold text-balance text-ink">Every official document, provable in one scan</h1>
          <p className="max-w-xl text-lg text-slate">
            Verified organisations issue tamper-proof documents to a person&apos;s email. The person shares them with one expiring URL,
            and the company sees the proof, not a file it can pass on.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="#demo" className={buttonVariants({ size: "lg", className: "h-11 px-5" })}>
              Try the demo
            </Link>
            <Link href="/check" className={buttonVariants({ variant: "outline", size: "lg", className: "h-11 px-5" })}>
              <FileSearch /> Check a document
            </Link>
          </div>
        </div>
        <CertificateStack />
      </section>

      <section id="demo" aria-labelledby="demo-heading" className="grid scroll-mt-8 gap-8">
        <div className="grid gap-2">
          <h2 id="demo-heading" className="text-2xl font-semibold text-ink">
            Try every role
          </h2>
          <p className="max-w-2xl text-slate">Each card signs in as a demo account with one click. The company needs no account at all.</p>
        </div>
        <Suspense fallback={<RolesSkeleton />}>
          <Roles />
        </Suspense>
      </section>

      <section aria-labelledby="how-heading" className="grid gap-8">
        <h2 id="how-heading" className="text-2xl font-semibold text-ink">
          How it works
        </h2>
        <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {steps.map((step, i) => (
            <li key={step.title} className="grid content-start gap-3 border-t-2 border-line pt-4 first:border-brand">
              <span className="font-heading text-sm font-semibold text-brand tabular-nums">Step {i + 1}</span>
              <h3 className="text-lg font-semibold text-ink">{step.title}</h3>
              <p className="text-sm text-slate">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-sm text-slate">
        <p>CREDENTIA, a demo for Politehnica University of Timișoara.</p>
        <nav aria-label="More" className="flex gap-6">
          <Link href="/check" className="hover:text-ink">
            Check a document
          </Link>
          <Link href="/demo/outbox" className="hover:text-ink">
            Demo outbox
          </Link>
        </nav>
      </footer>
    </PageShell>
  );
}

async function Roles() {
  return <DemoRoles companyHref={await getContainer().demoShareLink()} />;
}

function RolesSkeleton() {
  return (
    <div aria-hidden className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton key={i} className="h-64 rounded-xl" />
      ))}
    </div>
  );
}

/** The hero visual: a verified certificate on top of two more sheets of paper. */
function CertificateStack() {
  return (
    <div className="relative mx-auto w-full max-w-md py-6 lg:max-w-lg">
      <div aria-hidden className="absolute inset-x-4 inset-y-6 -rotate-6 rounded-xl border border-line bg-paper" />
      <div aria-hidden className="absolute inset-x-2 inset-y-6 rotate-3 rounded-xl border border-line bg-paper" />
      <CertificateCard
        organisation="Politehnica University of Timișoara"
        title="MSc Software Engineering"
        holder="Anna Schmidt"
        issuedOn="2026-07-03T12:00:00Z"
        credentialId="CRED-UPT-MSC-2026-0087"
        className="relative shadow-md"
        footer={
          <>
            <StatusBadge status="verified" />
            <span className="ml-auto flex items-center gap-1.5 text-xs text-slate">
              <ScanLine aria-hidden className="size-4" /> 4 of 4 checks passed
            </span>
          </>
        }
      />
    </div>
  );
}
