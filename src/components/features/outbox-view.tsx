import { ArrowLeft, Inbox, Mail } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/features/empty-state";
import { Seal } from "@/components/features/seal";
import { buttonVariants } from "@/components/ui/button";
import type { OutboxEmail } from "@/domain/ports/email-sender";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const buttonLabel = (link: string) =>
  link.includes("/register") ? "Create my account" : link.includes("/s/") ? "View the shared documents" : "View my documents";

/** A minimal email client: the list on the left, the open email on the right (stacked on a phone). */
export function OutboxView({ emails, selectedId }: { emails: OutboxEmail[]; selectedId?: string }) {
  if (emails.length === 0) {
    return <EmptyState icon={Inbox} title="No emails yet" description="Emails appear here when an organisation issues a document." />;
  }
  const selected = emails.find((e) => e.id === selectedId) ?? (selectedId ? undefined : emails[0]);

  return (
    <div className="grid overflow-hidden rounded-xl border border-line bg-surface md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <ul className={cn("divide-y divide-line md:max-h-[640px] md:overflow-auto md:border-r md:border-line", selectedId && "max-md:hidden")}>
        {emails.map((email) => (
          <li key={email.id}>
            <Link
              href={`/demo/outbox?id=${email.id}`}
              aria-current={email.id === selected?.id ? "true" : undefined}
              className={cn(
                "grid gap-0.5 px-4 py-3 transition-colors duration-150 hover:bg-canvas",
                email.id === selected?.id && "bg-brand-tint hover:bg-brand-tint",
              )}
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="truncate text-sm font-medium text-ink">{email.to}</span>
                <span className="shrink-0 text-xs text-slate tabular-nums">{formatDateTime(email.createdAt)}</span>
              </span>
              <span className="truncate text-sm text-slate">{email.subject}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className={cn("min-w-0", !selectedId && "max-md:hidden")}>
        {selected ? (
          <article className="grid gap-6 p-5 sm:p-8">
            <Link href="/demo/outbox" className="inline-flex items-center gap-1 text-sm text-brand md:hidden">
              <ArrowLeft aria-hidden className="size-4" /> All emails
            </Link>
            <header className="grid gap-3 border-b border-line pb-5">
              <h2 className="text-xl font-semibold text-ink">{selected.subject}</h2>
              <dl className="grid grid-cols-[3rem_1fr] gap-x-2 gap-y-1 text-sm">
                <dt className="text-slate">From</dt>
                <dd className="text-ink">CREDENTIA &lt;no-reply@credentia.demo&gt;</dd>
                <dt className="text-slate">To</dt>
                <dd className="break-all text-ink">{selected.to}</dd>
                <dt className="text-slate">Date</dt>
                <dd className="text-ink tabular-nums">{formatDateTime(selected.createdAt)}</dd>
              </dl>
            </header>
            <div className="grid justify-items-start gap-5 rounded-xl bg-canvas p-6">
              <Seal className="size-10" />
              <p className="max-w-prose text-base text-ink">{selected.body}</p>
              {selected.link && (
                <a href={selected.link} className={buttonVariants({ size: "lg", className: "h-11 px-5" })}>
                  {buttonLabel(selected.link)}
                </a>
              )}
              <p className="text-xs break-all text-slate">{selected.link}</p>
            </div>
          </article>
        ) : (
          <EmptyState icon={Mail} title="Email not found" description="It may have been cleared by a new seed. Choose another email." className="m-6" />
        )}
      </div>
    </div>
  );
}
