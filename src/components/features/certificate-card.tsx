import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Seal } from "@/components/features/seal";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export type CertificateCardProps = {
  organisation: string;
  title: string;
  holder: string;
  issuedOn: Date | string;
  credentialId: string;
  /** Top-right slot, for example the selection checkbox. */
  corner?: ReactNode;
  /** Footer strip under the paper: status badge and actions. */
  footer?: ReactNode;
  selected?: boolean;
  /** Revoked or not genuine: the seal is greyed out so it never reads as valid. */
  inactive?: boolean;
  className?: string;
};

/** A credential drawn as a small document: paper, organisation in small caps, Fraunces title, seal. */
export function CertificateCard({
  organisation,
  title,
  holder,
  issuedOn,
  credentialId,
  corner,
  footer,
  selected = false,
  inactive = false,
  className,
}: CertificateCardProps) {
  return (
    <article
      data-selected={selected || undefined}
      className={cn(
        "group/certificate flex flex-col overflow-hidden rounded-xl border border-line bg-surface transition-[translate,box-shadow,border-color] duration-200 ease-out",
        footer && "hover:-translate-y-0.5 hover:shadow-md",
        selected && "border-brand ring-2 ring-brand",
        className,
      )}
    >
      <div className="relative flex flex-1 bg-paper p-2">
        {/* Inner rule, as printed on certificate paper */}
        <div className="flex min-h-56 flex-1 flex-col rounded-lg border border-line px-5 pt-5 pb-4">
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs font-medium tracking-[0.08em] text-slate uppercase">{organisation}</p>
            {corner}
          </div>
          <h3 className="mt-5 font-serif text-xl leading-snug font-medium tracking-normal text-ink">{title}</h3>
          <p className="mt-2 font-serif text-base text-slate italic">{holder}</p>
          <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-3">
            <dl className="grid gap-0.5 text-xs">
              <dt className="sr-only">Issued on</dt>
              <dd className="text-ink tabular-nums">{formatDate(issuedOn)}</dd>
              <dt className="sr-only">Credential ID</dt>
              <dd className="font-mono text-slate">{credentialId}</dd>
            </dl>
            <Seal className={cn("-mb-1 size-11", inactive && "text-expired opacity-50")} />
          </div>
        </div>
      </div>
      {footer && <div className="flex items-center gap-2 border-t border-line px-4 py-3">{footer}</div>}
    </article>
  );
}

export function CertificateCardSkeleton({ withFooter = true }: { withFooter?: boolean }) {
  return (
    <div aria-hidden className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="p-2">
        <div className="flex min-h-56 flex-col gap-3 rounded-lg border border-line p-5">
          <Skeleton className="h-3 w-2/5" />
          <Skeleton className="mt-3 h-6 w-4/5" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="mt-auto h-3 w-1/2" />
        </div>
      </div>
      {withFooter && (
        <div className="flex items-center justify-between border-t border-line px-4 py-3">
          <Skeleton className="h-7 w-24 rounded-full" />
          <Skeleton className="h-8 w-20" />
        </div>
      )}
    </div>
  );
}
